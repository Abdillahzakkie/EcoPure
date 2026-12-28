"use client";
import styled from "styled-components";

export const HeadStyled = styled.div`
	display: flex;
	flex-direction: column;
	gap: 6px;
	margin-bottom: 20px;

	h1 {
		margin: 0;
		font-size: var(--ep-fs-xl);
	}
	p {
		margin: 0;
		color: var(--ep-muted);
		max-width: 64ch;
	}
`;

export const TabsStyled = styled.div`
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
	margin-bottom: 20px;
	padding-bottom: 20px;
	border-bottom: 1px solid var(--ep-line);
`;

export const TabStyled = styled.button<{ $on: boolean }>`
	min-height: 40px;
	padding: 8px 16px;
	border-radius: var(--ep-radius-pill);
	border: 1.5px solid ${({ $on }) => ($on ? "var(--ep-brand)" : "var(--ep-line)")};
	background: ${({ $on }) => ($on ? "var(--ep-brand)" : "var(--ep-surface)")};
	color: ${({ $on }) => ($on ? "var(--ep-brand-ink)" : "var(--ep-text)")};
	font-family: var(--ep-font-body);
	font-weight: 600;
	font-size: var(--ep-fs-sm);
	cursor: pointer;
`;

export const ToolbarStyled = styled.div`
	display: flex;
	align-items: center;
	justify-content: space-between;
	flex-wrap: wrap;
	gap: 12px;
	margin-bottom: 16px;

	h2 {
		margin: 0;
		font-size: var(--ep-fs-lg);
	}
`;

export const ListStyled = styled.ul`
	list-style: none;
	margin: 0;
	padding: 0;
	display: flex;
	flex-direction: column;
	gap: 10px;
`;

export const RowStyled = styled.li`
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px 16px;
	flex-wrap: wrap;
	padding: 14px 18px;
	background: var(--ep-surface);
	border: 1px solid var(--ep-line);
	border-radius: var(--ep-radius-md);
`;

export const RowMainStyled = styled.div`
	display: flex;
	flex-direction: column;
	gap: 3px;
	min-width: 0;

	strong {
		font-size: var(--ep-fs);
		overflow: hidden;
		text-overflow: ellipsis;
	}
	span {
		color: var(--ep-muted);
		font-size: var(--ep-fs-sm);
		display: -webkit-box;
		-webkit-line-clamp: 1;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
`;

export const RowActionsStyled = styled.div`
	display: flex;
	align-items: center;
	gap: 8px;
	flex: none;
`;

export const FieldsStyled = styled.div`
	display: flex;
	flex-direction: column;
	gap: 16px;
`;

export const SectionBoxStyled = styled.div`
	display: flex;
	flex-direction: column;
	gap: 12px;
	padding: 16px;
	background: var(--ep-surface-soft);
	border: 1px solid var(--ep-line);
	border-radius: var(--ep-radius-sm);
`;

export const PublishToggleStyled = styled.label`
	display: inline-flex;
	align-items: center;
	gap: 8px;
	margin-left: auto;
	font-size: var(--ep-fs-sm);
	color: var(--ep-muted);

	input {
		accent-color: var(--ep-brand);
		width: 18px;
		height: 18px;
	}
`;
