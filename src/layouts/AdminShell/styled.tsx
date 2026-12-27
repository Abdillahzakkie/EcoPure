"use client";
import Link from "next/link";
import styled from "styled-components";

export const ShellStyled = styled.div`
	min-height: 100dvh;
	background: var(--ep-bg);

	@media (min-width: 880px) {
		display: grid;
		grid-template-columns: 256px 1fr;
		align-items: start;
	}
`;

export const SidebarStyled = styled.aside`
	position: sticky;
	top: 0;
	z-index: 30;
	display: flex;
	align-items: center;
	gap: 12px 16px;
	flex-wrap: wrap;
	padding: 12px var(--ep-pad);
	background: var(--ep-surface);
	border-bottom: 1px solid var(--ep-line);

	@media (min-width: 880px) {
		flex-direction: column;
		align-items: stretch;
		flex-wrap: nowrap;
		gap: 4px;
		height: 100dvh;
		padding: 22px 16px;
		border-bottom: 0;
		border-right: 1px solid var(--ep-line);
	}
`;

export const BrandStyled = styled.div`
	display: flex;
	align-items: center;
	gap: 10px;
	color: var(--ep-brand);
	margin-right: auto;

	strong {
		font-family: var(--ep-font-display);
		font-weight: 700;
		color: var(--ep-brand-strong);
	}
	span {
		padding: 2px 10px;
		border-radius: var(--ep-radius-pill);
		background: var(--ep-surface-mint);
		color: var(--ep-brand);
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	@media (min-width: 880px) {
		margin: 4px 8px 18px;
	}
`;

export const NavStyled = styled.nav`
	display: flex;
	align-items: center;
	gap: 6px;
	flex-wrap: wrap;

	@media (min-width: 880px) {
		flex-direction: column;
		align-items: stretch;
		gap: 4px;
	}
`;

export const NavLinkStyled = styled(Link)<{ $on?: boolean }>`
	display: inline-flex;
	align-items: center;
	gap: 10px;
	min-height: 44px;
	padding: 10px 14px;
	border-radius: var(--ep-radius-md);
	text-decoration: none;
	font-weight: 600;
	font-size: var(--ep-fs-sm);
	color: ${({ $on }) => ($on ? "var(--ep-brand-ink)" : "var(--ep-text)")};
	background: ${({ $on }) => ($on ? "var(--ep-brand)" : "transparent")};

	svg {
		flex: none;
		opacity: ${({ $on }) => ($on ? 1 : 0.7)};
	}

	&:hover {
		background: ${({ $on }) => ($on ? "var(--ep-brand)" : "var(--ep-surface-soft)")};
	}
`;

export const SpacerStyled = styled.div`
	display: none;

	@media (min-width: 880px) {
		display: block;
		margin-top: auto;
	}
`;

export const AccountStyled = styled.div`
	display: flex;
	flex-direction: column;
	gap: 8px;

	@media (min-width: 880px) {
		padding-top: 14px;
		margin-top: 14px;
		border-top: 1px solid var(--ep-line);
	}
`;

export const EmailStyled = styled.span`
	display: none;

	@media (min-width: 880px) {
		display: block;
		padding: 0 6px;
		color: var(--ep-muted-2);
		font-size: 12px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
`;

export const MainStyled = styled.main`
	width: 100%;
	min-width: 0;
	max-width: 1080px;
	margin: 0 auto;
	padding: 28px var(--ep-pad) 72px;

	@media (min-width: 880px) {
		padding: 40px clamp(24px, 4vw, 56px) 80px;
	}
`;
