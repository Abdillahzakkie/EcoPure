"use client";
import { startRegistration } from "@simplewebauthn/browser";
import { type FormEvent, useState } from "react";
import useSWR from "swr";
import { Badge, Button, Empty, Failure, Field, Icon, Input, Label, Modal, Success } from "@/components";
import { api, fetcher } from "@/constants";
import { ActionsStyled, CardStyled, FormStyled, HeadStyled, ListStyled } from "./styled";

interface IPasskey {
	id: string;
	deviceName: string;
	createdAt: string;
}

interface IAdmin {
	id: string;
	email: string;
	name: string;
	status: "active" | "disabled";
	createdAt: string;
}

function formatDate(iso: string): string {
	return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// Pull the server's error message off an axios failure, else a friendly fallback.
function errorText(error: unknown, fallback: string): string {
	const message = (error as { response?: { data?: { error?: string } } })?.response?.data?.error;
	return typeof message === "string" ? message : fallback;
}

// The admin account page: change your own password, manage the admin team (reset
// a locked-out admin's password, remove an admin — never yourself), and register
// or remove passkeys.
export default function AdminAccountWrapper() {
	return (
		<>
			<HeadStyled>
				<h1>Account</h1>
				<p>Change your password, manage who can sign in, and add passkeys.</p>
			</HeadStyled>

			<PasswordCard />
			<TeamCard />
			<PasskeysCard />
		</>
	);
}

// Change the signed-in admin's own password.
function PasswordCard() {
	const [current, setCurrent] = useState("");
	const [next, setNext] = useState("");
	const [confirm, setConfirm] = useState("");
	const [busy, setBusy] = useState(false);
	const [notice, setNotice] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	async function onSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setNotice(null);
		setError(null);
		if (next.length < 8) {
			setError("Use at least 8 characters for the new password.");
			return;
		}
		if (next !== confirm) {
			setError("The new passwords do not match.");
			return;
		}
		setBusy(true);
		try {
			await api().patch("/api/admin/account/password", { currentPassword: current, newPassword: next });
			setNotice("Password updated.");
			setCurrent("");
			setNext("");
			setConfirm("");
		} catch (err) {
			setError(errorText(err, "Could not update your password. Check your current password and try again."));
		} finally {
			setBusy(false);
		}
	}

	return (
		<CardStyled>
			<h2>Password</h2>
			{notice && <Success title={notice} />}
			{error && <Failure title="Could not update password" description={error} />}
			<FormStyled onSubmit={onSubmit} noValidate>
				<Field>
					<Label htmlFor="current-password" required>
						Current password
					</Label>
					<Input
						id="current-password"
						type="password"
						autoComplete="current-password"
						value={current}
						onChange={(event) => setCurrent(event.target.value)}
					/>
				</Field>
				<Field>
					<Label htmlFor="new-password" required>
						New password
					</Label>
					<Input
						id="new-password"
						type="password"
						autoComplete="new-password"
						value={next}
						onChange={(event) => setNext(event.target.value)}
					/>
				</Field>
				<Field>
					<Label htmlFor="confirm-password" required>
						Confirm new password
					</Label>
					<Input
						id="confirm-password"
						type="password"
						autoComplete="new-password"
						value={confirm}
						onChange={(event) => setConfirm(event.target.value)}
					/>
				</Field>
				<Button type="submit" disabled={busy}>
					{busy ? "Saving…" : "Update password"}
				</Button>
			</FormStyled>
		</CardStyled>
	);
}

// List admin users and manage them: reset a locked-out admin's password, or
// remove an admin. The signed-in admin can never remove their own account.
function TeamCard() {
	const { data, isLoading, mutate } = useSWR<{ items: IAdmin[]; currentId: string }>("/api/admin/users", fetcher);
	const admins = data?.items ?? [];
	const currentId = data?.currentId;
	const [resetting, setResetting] = useState<IAdmin | null>(null);
	const [busyId, setBusyId] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	async function remove(user: IAdmin) {
		if (!window.confirm(`Remove ${user.email}? They will no longer be able to sign in.`)) return;
		setBusyId(user.id);
		setError(null);
		try {
			await api().delete(`/api/admin/users/${user.id}`);
			await mutate();
		} catch (err) {
			setError(errorText(err, "Could not remove that admin. Try again."));
		} finally {
			setBusyId(null);
		}
	}

	return (
		<CardStyled>
			<h2>Admin users</h2>
			{error && <Failure title="Could not update admins" description={error} />}

			{!isLoading && admins.length === 0 && (
				<Empty title="No admins found" description="Seed an owner account to sign in." />
			)}

			{admins.length > 0 && (
				<ListStyled>
					{admins.map((user) => {
						const isSelf = user.id === currentId;
						return (
							<li key={user.id}>
								<div>
									<strong>{user.name}</strong>
									<span>
										{user.email}
										{user.status === "disabled" ? " · disabled" : ""}
									</span>
								</div>
								<ActionsStyled>
									{isSelf ? (
										<Badge tone="brand">You</Badge>
									) : (
										<>
											<Button
												variant="outline"
												onClick={() => setResetting(user)}
												disabled={busyId === user.id}
											>
												<Icon name="edit" size={16} />
												Reset password
											</Button>
											<Button
												variant="ghost"
												onClick={() => remove(user)}
												disabled={busyId === user.id}
											>
												<Icon name="close" size={16} />
												Remove
											</Button>
										</>
									)}
								</ActionsStyled>
							</li>
						);
					})}
				</ListStyled>
			)}

			{resetting && (
				<ResetPasswordModal
					user={resetting}
					onClose={() => setResetting(null)}
					onDone={() => {
						setResetting(null);
						mutate();
					}}
				/>
			)}
		</CardStyled>
	);
}

// Set a new password for another admin after a lockout.
function ResetPasswordModal({ user, onClose, onDone }: { user: IAdmin; onClose: () => void; onDone: () => void }) {
	const [next, setNext] = useState("");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function save() {
		if (next.length < 8) {
			setError("Use at least 8 characters.");
			return;
		}
		setBusy(true);
		setError(null);
		try {
			await api().patch(`/api/admin/users/${user.id}`, { newPassword: next });
			onDone();
		} catch (err) {
			setError(errorText(err, "Could not reset the password. Try again."));
		} finally {
			setBusy(false);
		}
	}

	return (
		<Modal
			open
			onClose={onClose}
			title={`Reset password for ${user.email}`}
			footer={
				<>
					<Button variant="ghost" onClick={onClose} disabled={busy}>
						Cancel
					</Button>
					<Button onClick={save} disabled={busy}>
						{busy ? "Saving…" : "Set new password"}
					</Button>
				</>
			}
		>
			{error && <Failure title="Could not reset password" description={error} />}
			<Field>
				<Label htmlFor="reset-password" required>
					New password
				</Label>
				<Input
					id="reset-password"
					type="password"
					autoComplete="new-password"
					value={next}
					onChange={(event) => setNext(event.target.value)}
				/>
			</Field>
		</Modal>
	);
}

// Register and remove passkeys. A passkey is additive to the password login.
function PasskeysCard() {
	const { data, isLoading, mutate } = useSWR<{ items: IPasskey[] }>("/api/admin/passkeys", fetcher);
	const passkeys = data?.items ?? [];
	const [busy, setBusy] = useState(false);
	const [notice, setNotice] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	async function addPasskey() {
		setBusy(true);
		setError(null);
		setNotice(null);
		try {
			const optionsRes = await fetch("/api/auth/passkey/register/options", { method: "POST" });
			if (!optionsRes.ok) throw new Error("options");
			const options = await optionsRes.json();
			const response = await startRegistration({ optionsJSON: options });
			const deviceName = `Passkey · ${new Date().toLocaleDateString("en-GB")}`;
			const verifyRes = await fetch("/api/auth/passkey/register/verify", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ response, deviceName }),
			});
			if (!verifyRes.ok) {
				const body = await verifyRes.json().catch(() => ({}));
				setError(
					body?.error === "Passkey already registered."
						? "This device already has a passkey."
						: "That didn't work. Try adding the passkey again.",
				);
				return;
			}
			setNotice("Passkey added. You can sign in with this device from now on.");
			await mutate();
		} catch {
			setError("Passkeys aren't available on this device or browser.");
		} finally {
			setBusy(false);
		}
	}

	async function removePasskey(id: string) {
		setBusy(true);
		setError(null);
		try {
			await api().delete(`/api/admin/passkeys/${id}`);
			await mutate();
		} catch {
			setError("Could not remove that passkey. Try again.");
		} finally {
			setBusy(false);
		}
	}

	return (
		<CardStyled>
			<h2>Passkeys</h2>
			<p>Add a passkey to sign in with your fingerprint, face, or device PIN. Your password still works too.</p>
			{notice && <Success title={notice} />}
			{error && <Failure title="Passkey problem" description={error} />}

			{!isLoading && passkeys.length === 0 && !notice && (
				<Empty
					title="No passkeys yet"
					description="Add one on this device to sign in without a password next time."
				/>
			)}

			{passkeys.length > 0 && (
				<ListStyled>
					{passkeys.map((passkey) => (
						<li key={passkey.id}>
							<div>
								<strong>{passkey.deviceName}</strong>
								<span>Added {formatDate(passkey.createdAt)}</span>
							</div>
							<Button variant="ghost" onClick={() => removePasskey(passkey.id)} disabled={busy}>
								<Icon name="close" size={16} />
								Remove
							</Button>
						</li>
					))}
				</ListStyled>
			)}

			<Button onClick={addPasskey} disabled={busy}>
				<Icon name="plus" size={16} />
				{busy ? "Working…" : "Add a passkey"}
			</Button>
		</CardStyled>
	);
}
