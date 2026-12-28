import { BrandLinkStyled, LogoImgStyled, MarkStyled, NameStyled, TagStyled, WordStyled } from "./styled";

interface IBrandLogoProps {
	// Use the light variant on the dark footer.
	light?: boolean;
	href?: string;
	// Admin branding. When set, the uploaded logo and business name replace the
	// built-in wordmark; each is optional and falls back on its own.
	logoUrl?: string;
	name?: string;
	tagline?: string;
}

// The brand lockup. By default it draws the EcoPure leaf mark and two-line
// wordmark; the leaf fills with currentColor so one component serves the header
// (green) and the footer (white). When the owner uploads a logo or sets a
// business name in admin Settings, those replace the defaults.
export default function BrandLogo({ light, href = "/", logoUrl, name, tagline }: IBrandLogoProps) {
	const label = name ?? "EcoPure Cleaning";

	if (logoUrl) {
		return (
			<BrandLinkStyled href={href} $light={light} aria-label={`${label}, home`}>
				<LogoImgStyled src={logoUrl} alt={label} />
			</BrandLinkStyled>
		);
	}

	// Default wordmark. A custom business name replaces "EcoPure" and shows its
	// own tagline (if any); the stock brand keeps the "Cleaning" strapline.
	const nameText = name ?? "EcoPure";
	const tagText = name ? tagline : "Cleaning";

	return (
		<BrandLinkStyled href={href} $light={light} aria-label={`${label}, home`}>
			<MarkStyled $light={light} aria-hidden="true">
				<svg width="38" height="38" viewBox="0 0 38 38" fill="none" focusable="false">
					<path
						d="M12 31C5 26 5 16 11.5 11.5 18 7 23 8 31 5c1 9-1 15-6 19-4 3.2-9 3.6-13 7Z"
						fill="currentColor"
					/>
					<path d="M9 33c1-6 5-10 12-13" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
					<circle cx="27" cy="12" r="2.4" fill="var(--ep-accent)" />
					<path d="M31 7l.9 2.1 2.1.9-2.1.9L31 13l-.9-2.1-2.1-.9 2.1-.9Z" fill="var(--ep-accent)" />
				</svg>
			</MarkStyled>
			<WordStyled>
				<NameStyled>{nameText}</NameStyled>
				{tagText && <TagStyled $light={light}>{tagText}</TagStyled>}
			</WordStyled>
		</BrandLinkStyled>
	);
}
