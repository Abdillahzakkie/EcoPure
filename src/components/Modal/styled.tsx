"use client";
import styled from "styled-components";

export const OverlayStyled = styled.div`
	position: fixed;
	inset: 0;
	z-index: 60;
	display: flex;
	align-items: flex-start;
	justify-content: center;
	padding: clamp(12px, 5vh, 56px) 16px;
	overflow-y: auto;
	background: rgba(15, 61, 38, 0.46);
	backdrop-filter: blur(2px);
	animation: ep-modal-fade 0.14s ease-out;

	@keyframes ep-modal-fade {
		from {
			opacity: 0;
		}
	}
`;

export const PanelStyled = styled.div`
	width: 100%;
	max-width: 640px;
	margin: auto;
	background: var(--ep-surface);
	border: 1px solid var(--ep-line);
	border-radius: var(--ep-radius-card);
	box-shadow: var(--ep-shadow);
	display: flex;
	flex-direction: column;
	max-height: calc(100dvh - clamp(24px, 10vh, 112px));
	animation: ep-modal-rise 0.16s ease-out;

	@keyframes ep-modal-rise {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}
`;

export const HeaderStyled = styled.header`
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16px;
	padding: 20px 24px;
	border-bottom: 1px solid var(--ep-line);

	h2 {
		margin: 0;
		font-size: var(--ep-fs-lg);
		color: var(--ep-brand-strong);
	}
`;

export const CloseStyled = styled.button`
	flex: none;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 40px;
	height: 40px;
	border-radius: var(--ep-radius-pill);
	border: 1px solid transparent;
	background: transparent;
	color: var(--ep-muted);
	cursor: pointer;

	&:hover {
		background: var(--ep-surface-soft);
		color: var(--ep-text);
	}
`;

export const BodyStyled = styled.div`
	padding: 24px;
	overflow-y: auto;
`;

export const FooterStyled = styled.footer`
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 12px;
	padding: 16px 24px;
	border-top: 1px solid var(--ep-line);
	background: var(--ep-surface-soft);
	border-radius: 0 0 var(--ep-radius-card) var(--ep-radius-card);
`;
