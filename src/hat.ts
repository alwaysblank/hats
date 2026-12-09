import {WidgetType} from '@codemirror/view';
import Hats from './main';

export type HeadingLevel = 1|2|3|4|5|6;

export class HatWidget extends WidgetType {
	builder: HatElementBuilder;
	constructor(private plugin: Hats, private level: HeadingLevel, private content: string) {
		super();
		this.builder = new HatElementBuilder(this.plugin, this.level, this.content);
	}
	toDOM(): HTMLElement {
		return this.builder.build();
	}
}

export class HatElementBuilder {
	matchedGlyph: undefined|string;
	constructor(private plugin: Hats, private level: HeadingLevel, private content: string) {
		const {custom} = this.plugin.settings;
		for (const {glyph, matcher, isRegex} of custom || []) {
			if (isRegex) {
				if (new RegExp(matcher, 'im').test(this.content)) {
					this.matchedGlyph = glyph;
					break;
				}
			}
			if (matcher && matcher.toUpperCase() === this.content.toUpperCase()) {
				this.matchedGlyph = glyph;
				break;
			}
		}
	}

	build(): HTMLElement {
		return createSpan({
			cls: ['hat', `hat--level-${this.level}`, `hat--glyphset-${this.plugin.settings.glyphset}`],
			attr: {
				'data-hat-content': this.content.toUpperCase(),
				style: this.matchedGlyph ? `--hat-content: '${this.matchedGlyph}'` : '',
			},
		});
	}
}

export const getHatElement = (level: HeadingLevel, text: string = '') => {
	return createSpan({
		cls: ['hat', `hat--level-${level}`],
		attr: {
			'data-hat-content': text.toUpperCase(),
			style: text
		},
	});
}

export const isValidLevel = (level: number): level is HeadingLevel => {
	return [1,2,3,4,5,6].includes(level);
}

