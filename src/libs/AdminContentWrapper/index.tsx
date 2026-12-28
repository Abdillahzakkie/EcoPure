"use client";
import { useRef, useState } from "react";
import { Button, Empty, Failure, Field, Hint, Icon, Input, Label, Modal } from "@/components";
import { createContentItem, deleteContentItem, updateContentItem, uploadImage, useContentList } from "@/hooks";
import type { IContentRecord } from "@/server/services/content";
import {
	FieldsStyled,
	HeadStyled,
	ListStyled,
	PublishToggleStyled,
	RowActionsStyled,
	RowMainStyled,
	RowStyled,
	SectionBoxStyled,
	TabStyled,
	TabsStyled,
	ToolbarStyled,
} from "./styled";

type TFieldSpec = { key: string; label: string; area?: boolean; number?: boolean; image?: boolean };

const TABS: { type: string; label: string; singular: string }[] = [
	{ type: "service", label: "Services", singular: "service" },
	{ type: "review", label: "Reviews", singular: "review" },
	{ type: "faq", label: "FAQ", singular: "FAQ" },
	{ type: "step", label: "Steps", singular: "step" },
	{ type: "reason", label: "Reasons", singular: "reason" },
	{ type: "gallery", label: "Gallery", singular: "gallery item" },
	{ type: "settings", label: "Settings", singular: "site settings" },
	{ type: "legal", label: "Legal", singular: "page" },
];

const SPECS: Record<string, TFieldSpec[]> = {
	service: [
		{ key: "title", label: "Title" },
		{ key: "blurb", label: "Card blurb", area: true },
		{ key: "body", label: "Long copy", area: true },
		{ key: "icon", label: "Icon key (home, office, deep, tenancy, movein, oneoff)" },
	],
	review: [
		{ key: "author", label: "Customer name" },
		{ key: "context", label: "Context (for example, Home clean)" },
		{ key: "quote", label: "Review", area: true },
		{ key: "rating", label: "Rating (1–5)", number: true },
	],
	faq: [
		{ key: "question", label: "Question" },
		{ key: "answer", label: "Answer", area: true },
	],
	step: [
		{ key: "title", label: "Title" },
		{ key: "detail", label: "Detail", area: true },
	],
	reason: [
		{ key: "title", label: "Title" },
		{ key: "detail", label: "Detail", area: true },
	],
	gallery: [
		{ key: "title", label: "Title" },
		{ key: "caption", label: "Caption", area: true },
		{ key: "image", label: "Illustration key or image URL", image: true },
	],
	settings: [
		{ key: "phone", label: "Phone" },
		{ key: "email", label: "Email" },
		{ key: "serviceArea", label: "Service area" },
		{ key: "addressNote", label: "Address note (optional)" },
		{ key: "notifyEmail", label: "Booking notice email (where new requests go)" },
		{ key: "fromEmail", label: "Sender address (must match your verified email domain)" },
		{ key: "businessName", label: "Business name (shown in the header, footer, and browser tab)" },
		{ key: "tagline", label: "Tagline (short strapline shown in the footer and metadata)" },
		{ key: "logoUrl", label: "Logo image (replaces the wordmark; leave blank to keep it)", image: true },
		{ key: "faviconUrl", label: "Favicon (browser-tab icon)", image: true },
	],
};

// The CMS editor. Each tab lists one content type as compact rows; editing and
// adding happen in a modal so the list stays scannable. A save validates the
// type's schema on the server, writes the document, and revalidates public pages.
export default function AdminContentWrapper() {
	const [type, setType] = useState("service");

	return (
		<>
			<HeadStyled>
				<h1>Content</h1>
				<p>Edit the words on the public site. Changes go live within moments of saving.</p>
			</HeadStyled>
			<TabsStyled>
				{TABS.map((tab) => (
					<TabStyled key={tab.type} type="button" $on={type === tab.type} onClick={() => setType(tab.type)}>
						{tab.label}
					</TabStyled>
				))}
			</TabsStyled>

			{type === "legal" ? <LegalEditor /> : <ListEditor type={type} />}
		</>
	);
}

function labelFor(type: string): { label: string; singular: string } {
	const tab = TABS.find((t) => t.type === type);
	return { label: tab?.label ?? type, singular: tab?.singular ?? type };
}

function rowTitle(type: string, item: IContentRecord): string {
	if (type === "settings") return "Site settings";
	const specs = SPECS[type] ?? [];
	const first = specs[0] ? item.data?.[specs[0].key] : undefined;
	return first ? String(first) : item.slug;
}

function rowMeta(type: string, item: IContentRecord): string {
	if (type === "settings") {
		return [item.data?.phone, item.data?.email].filter(Boolean).map(String).join(" · ");
	}
	const specs = SPECS[type] ?? [];
	const second = specs[1] ? item.data?.[specs[1].key] : undefined;
	const base = second ? String(second) : "";
	return type === "review" && item.published === false ? [base, "Hidden"].filter(Boolean).join(" · ") : base;
}

// The generic editor for a content type backed by a field spec. Reviews add and
// delete; other types edit in place. Settings is a single document.
function ListEditor({ type }: { type: string }) {
	const { items, error, isLoading, mutate } = useContentList(type);
	const specs = SPECS[type] ?? [];
	const canAdd = type === "review";
	const canDelete = type === "review";
	const canPublish = type === "review";
	const { label, singular } = labelFor(type);
	const [editing, setEditing] = useState<{ item?: IContentRecord; isNew?: boolean } | null>(null);

	async function onCreate(data: Record<string, unknown>) {
		await createContentItem(type, { slug: `${type}-${crypto.randomUUID()}`, data, order: items.length });
		await mutate();
	}

	if (error) return <Failure title="Could not load content" description="Refresh the page to try again." />;
	if (isLoading) return <p style={{ color: "var(--ep-muted)" }}>Loading…</p>;

	return (
		<>
			<ToolbarStyled>
				<h2>{label}</h2>
				{canAdd && (
					<Button onClick={() => setEditing({ isNew: true })}>
						<Icon name="plus" size={16} />
						Add review
					</Button>
				)}
			</ToolbarStyled>

			{items.length === 0 ? (
				<Empty
					title={`No ${label.toLowerCase()} yet`}
					description={
						canAdd
							? "Add the first item with the button above."
							: "Run the seed to load the starter content."
					}
				/>
			) : (
				<ListStyled>
					{items.map((item) => (
						<RowStyled key={item.id}>
							<RowMainStyled>
								<strong>{rowTitle(type, item)}</strong>
								<span>{rowMeta(type, item)}</span>
							</RowMainStyled>
							<RowActionsStyled>
								<Button variant="outline" onClick={() => setEditing({ item })}>
									<Icon name="edit" size={16} />
									Edit
								</Button>
							</RowActionsStyled>
						</RowStyled>
					))}
				</ListStyled>
			)}

			{editing && (
				<ContentModal
					type={type}
					singular={singular}
					specs={specs}
					item={editing.item}
					isNew={editing.isNew}
					canPublish={canPublish}
					canDelete={canDelete && !editing.isNew}
					onCreate={onCreate}
					onChanged={mutate}
					onClose={() => setEditing(null)}
				/>
			)}
		</>
	);
}

interface IContentModalProps {
	type: string;
	singular: string;
	specs: TFieldSpec[];
	item?: IContentRecord;
	isNew?: boolean;
	canPublish?: boolean;
	canDelete?: boolean;
	onCreate: (data: Record<string, unknown>) => Promise<void>;
	onChanged: () => void;
	onClose: () => void;
}

function ContentModal({
	type,
	singular,
	specs,
	item,
	isNew,
	canPublish,
	canDelete,
	onCreate,
	onChanged,
	onClose,
}: IContentModalProps) {
	const [values, setValues] = useState<Record<string, string>>(() => {
		const initial: Record<string, string> = {};
		for (const spec of specs) {
			const raw = item?.data?.[spec.key];
			initial[spec.key] = raw === undefined || raw === null ? "" : String(raw);
		}
		return initial;
	});
	const [published, setPublished] = useState(item?.published ?? true);
	const [state, setState] = useState<"idle" | "saving" | "error">("idle");
	const [message, setMessage] = useState<string | null>(null);

	function buildData(): Record<string, unknown> {
		const data: Record<string, unknown> = {};
		for (const spec of specs) {
			const value = values[spec.key]?.trim() ?? "";
			if (spec.number) {
				if (value) data[spec.key] = Number(value);
			} else if (value) {
				data[spec.key] = value;
			}
		}
		return data;
	}

	async function onSave() {
		setState("saving");
		setMessage(null);
		try {
			if (isNew) {
				await onCreate(buildData());
			} else if (item) {
				await updateContentItem(type, item.id, { data: buildData(), published });
				await onChanged();
			}
			onClose();
		} catch {
			setState("error");
			setMessage("Check the fields and try again.");
		}
	}

	async function onDelete() {
		if (!item) return;
		setState("saving");
		setMessage(null);
		try {
			await deleteContentItem(type, item.id);
			await onChanged();
			onClose();
		} catch {
			setState("error");
			setMessage("Could not delete. Try again.");
		}
	}

	const footer = (
		<>
			<Button onClick={onSave} disabled={state === "saving"}>
				{state === "saving" ? "Saving…" : isNew ? "Add" : "Save"}
			</Button>
			<Button variant="ghost" onClick={onClose} disabled={state === "saving"}>
				Cancel
			</Button>
			{canDelete && item && (
				<Button variant="ghost" onClick={onDelete} disabled={state === "saving"}>
					<Icon name="close" size={16} />
					Delete
				</Button>
			)}
			{canPublish && (
				<PublishToggleStyled>
					<input
						type="checkbox"
						checked={published}
						onChange={(event) => setPublished(event.target.checked)}
					/>
					Published
				</PublishToggleStyled>
			)}
		</>
	);

	return (
		<Modal open onClose={onClose} title={`${isNew ? "Add" : "Edit"} ${singular}`} footer={footer}>
			{state === "error" && (
				<div style={{ marginBottom: 16 }}>
					<Failure title="That didn't save" description={message ?? "Try again."} />
				</div>
			)}
			<FieldsStyled>
				{specs.map((spec) => (
					<Field key={spec.key}>
						<Label htmlFor={`field-${spec.key}`}>{spec.label}</Label>
						<Input
							id={`field-${spec.key}`}
							multiline={spec.area}
							type={spec.number ? "number" : "text"}
							value={values[spec.key] ?? ""}
							onChange={(event) => setValues((prev) => ({ ...prev, [spec.key]: event.target.value }))}
						/>
						{spec.image && (
							<ImageUpload onUploaded={(url) => setValues((prev) => ({ ...prev, [spec.key]: url }))} />
						)}
					</Field>
				))}
			</FieldsStyled>
		</Modal>
	);
}

// Upload an image to ImageKit and hand the hosted URL back to the field. When
// upload is disabled (placeholder keys), it prompts the owner to paste a URL.
function ImageUpload({ onUploaded }: { onUploaded: (url: string) => void }) {
	const inputRef = useRef<HTMLInputElement>(null);
	const [state, setState] = useState<"idle" | "uploading" | "disabled" | "error">("idle");

	async function onFile(file: File | undefined) {
		if (!file) return;
		setState("uploading");
		try {
			onUploaded(await uploadImage(file));
			setState("idle");
		} catch (error) {
			const status = (error as { response?: { status?: number } }).response?.status;
			setState(status === 503 ? "disabled" : "error");
		}
	}

	return (
		<div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 6 }}>
			<input
				ref={inputRef}
				type="file"
				accept="image/*"
				hidden
				onChange={(event) => onFile(event.target.files?.[0])}
			/>
			<Button variant="outline" onClick={() => inputRef.current?.click()} disabled={state === "uploading"}>
				<Icon name="plus" size={16} />
				{state === "uploading" ? "Uploading…" : "Upload image"}
			</Button>
			{state === "disabled" && <Hint>Image upload is not set up yet. Paste an image URL above instead.</Hint>}
			{state === "error" && <Hint>The upload failed. Try again, or paste an image URL above.</Hint>}
		</div>
	);
}

interface ILegalData {
	title: string;
	updated?: string;
	sections: { heading: string; body: string }[];
}

// The legal editor: privacy and terms, each a title plus heading/body sections,
// edited in a modal.
function LegalEditor() {
	const { items, error, isLoading, mutate } = useContentList("legal");
	const [editing, setEditing] = useState<IContentRecord | null>(null);

	if (error) return <Failure title="Could not load legal pages" description="Refresh the page to try again." />;
	if (isLoading) return <p style={{ color: "var(--ep-muted)" }}>Loading…</p>;

	return (
		<>
			<ToolbarStyled>
				<h2>Legal</h2>
			</ToolbarStyled>
			<ListStyled>
				{items.map((item) => (
					<RowStyled key={item.id}>
						<RowMainStyled>
							<strong style={{ textTransform: "capitalize" }}>{item.slug}</strong>
							<span>{String((item.data as unknown as ILegalData).title ?? "")}</span>
						</RowMainStyled>
						<RowActionsStyled>
							<Button variant="outline" onClick={() => setEditing(item)}>
								<Icon name="edit" size={16} />
								Edit
							</Button>
						</RowActionsStyled>
					</RowStyled>
				))}
			</ListStyled>

			{editing && <LegalModal item={editing} onChanged={mutate} onClose={() => setEditing(null)} />}
		</>
	);
}

function LegalModal({
	item,
	onChanged,
	onClose,
}: {
	item: IContentRecord;
	onChanged: () => void;
	onClose: () => void;
}) {
	const data = item.data as unknown as ILegalData;
	const [title, setTitle] = useState(data.title ?? "");
	const [updated, setUpdated] = useState(data.updated ?? "");
	const [sections, setSections] = useState(data.sections ?? []);
	const [state, setState] = useState<"idle" | "saving" | "error">("idle");

	function setSection(index: number, key: "heading" | "body", value: string) {
		setSections((prev) => prev.map((section, i) => (i === index ? { ...section, [key]: value } : section)));
	}

	async function onSave() {
		setState("saving");
		try {
			await updateContentItem("legal", item.id, { data: { title, updated: updated || undefined, sections } });
			await onChanged();
			onClose();
		} catch {
			setState("error");
		}
	}

	const footer = (
		<>
			<Button onClick={onSave} disabled={state === "saving"}>
				{state === "saving" ? "Saving…" : "Save"}
			</Button>
			<Button variant="ghost" onClick={onClose} disabled={state === "saving"}>
				Cancel
			</Button>
			<Button variant="outline" onClick={() => setSections((prev) => [...prev, { heading: "", body: "" }])}>
				<Icon name="plus" size={16} />
				Add section
			</Button>
		</>
	);

	return (
		<Modal open onClose={onClose} title={`Edit ${item.slug} page`} footer={footer}>
			{state === "error" && (
				<div style={{ marginBottom: 16 }}>
					<Failure title="That didn't save" description="Check the fields and try again." />
				</div>
			)}
			<FieldsStyled>
				<Field>
					<Label htmlFor="legal-title">Title</Label>
					<Input id="legal-title" value={title} onChange={(event) => setTitle(event.target.value)} />
				</Field>
				<Field>
					<Label htmlFor="legal-updated">Last updated</Label>
					<Input id="legal-updated" value={updated} onChange={(event) => setUpdated(event.target.value)} />
				</Field>
				{sections.map((section, index) => (
					<SectionBoxStyled key={index}>
						<Field>
							<Label htmlFor={`legal-h-${index}`}>Heading</Label>
							<Input
								id={`legal-h-${index}`}
								value={section.heading}
								onChange={(event) => setSection(index, "heading", event.target.value)}
							/>
						</Field>
						<Field>
							<Label htmlFor={`legal-b-${index}`}>Body</Label>
							<Input
								id={`legal-b-${index}`}
								multiline
								value={section.body}
								onChange={(event) => setSection(index, "body", event.target.value)}
							/>
						</Field>
						<Button
							variant="ghost"
							onClick={() => setSections((prev) => prev.filter((_, i) => i !== index))}
						>
							<Icon name="close" size={16} />
							Remove section
						</Button>
					</SectionBoxStyled>
				))}
			</FieldsStyled>
		</Modal>
	);
}
