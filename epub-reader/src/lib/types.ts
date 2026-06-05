export interface BookSummary {
	id: string;
	title: string;
	author: string;
	description: string | null;
	language: string | null;
	publisher: string | null;
	fileName: string;
	fileSize: number;
	coverMime: string | null;
	location: string | null;
	progress: number;
	addedAt: string;
	lastReadAt: string | null;
}

export type AppTheme = 'light' | 'dark';
export type ReaderTheme = 'white' | 'sepia' | 'night';
export type Flow = 'paginated' | 'scrolled';

export interface AppSettings {
	id: string;
	theme: AppTheme;
	readerTheme: ReaderTheme;
	fontFamily: string;
	fontSize: number;
	lineHeight: number;
	margin: number;
	flow: Flow;
}

export const FONT_CHOICES: { label: string; value: string }[] = [
	{ label: 'Georgia', value: 'Georgia, serif' },
	{ label: 'Palatino', value: '"Palatino Linotype", Palatino, serif' },
	{ label: 'Times', value: '"Times New Roman", Times, serif' },
	{ label: 'Iowan', value: '"Iowan Old Style", "Apple Garamond", serif' },
	{ label: 'San Francisco', value: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
	{ label: 'Helvetica', value: 'Helvetica, Arial, sans-serif' },
	{ label: 'Verdana', value: 'Verdana, Geneva, sans-serif' }
];
