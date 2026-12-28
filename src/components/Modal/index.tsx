"use client";
import { type KeyboardEvent as ReactKeyboardEvent, type ReactNode, useCallback, useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import Icon from "@/components/Icon";
import { BodyStyled, CloseStyled, FooterStyled, HeaderStyled, OverlayStyled, PanelStyled } from "./styled";

interface IModalProps {
	open: boolean;
	onClose: () => void;
	title: string;
	children: ReactNode;
	footer?: ReactNode;
}

const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// An accessible overlay dialog: Esc and backdrop clicks close it, focus is trapped
// inside while open and restored to the trigger on close, and the page behind is
// scroll-locked. Rendered through a portal so it is never clipped by a parent.
export default function Modal({ open, onClose, title, children, footer }: IModalProps) {
	const panelRef = useRef<HTMLDivElement>(null);
	const titleId = useId();

	const onKeyDown = useCallback(
		(event: ReactKeyboardEvent<HTMLDivElement>) => {
			if (event.key === "Escape") {
				event.stopPropagation();
				onClose();
				return;
			}
			if (event.key !== "Tab") return;
			const nodes = panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
			if (!nodes || nodes.length === 0) return;
			const first = nodes[0];
			const last = nodes[nodes.length - 1];
			const active = document.activeElement;
			if (event.shiftKey && active === first) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && active === last) {
				event.preventDefault();
				first.focus();
			}
		},
		[onClose],
	);

	// Lock body scroll and move focus into the dialog while it is open; restore the
	// previously focused element when it closes.
	useEffect(() => {
		if (!open) return;
		const previous = document.activeElement as HTMLElement | null;
		const { overflow } = document.body.style;
		document.body.style.overflow = "hidden";
		const firstField = panelRef.current?.querySelector<HTMLElement>(FOCUSABLE);
		firstField?.focus();
		return () => {
			document.body.style.overflow = overflow;
			previous?.focus?.();
		};
	}, [open]);

	if (!open || typeof document === "undefined") return null;

	return createPortal(
		<OverlayStyled onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
			<PanelStyled ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={onKeyDown}>
				<HeaderStyled>
					<h2 id={titleId}>{title}</h2>
					<CloseStyled type="button" onClick={onClose} aria-label="Close">
						<Icon name="close" size={18} />
					</CloseStyled>
				</HeaderStyled>
				<BodyStyled>{children}</BodyStyled>
				{footer && <FooterStyled>{footer}</FooterStyled>}
			</PanelStyled>
		</OverlayStyled>,
		document.body,
	);
}
