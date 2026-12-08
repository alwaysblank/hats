import {WidgetType} from '@codemirror/view';

export type HeadingLevel = 1|2|3|4|5|6;

export class HatWidget extends WidgetType {
	constructor(private level: HeadingLevel, private content: string) {
		super();
	}
	toDOM(): HTMLElement {
		return getHatElement(this.level, this.content);
	}
}

export const getHatElement = (level: HeadingLevel, text: string = '') => {
	return createSpan({
		cls: ['hat', `hat--level-${level}`],
		attr: {'data-hat-content': text.toUpperCase()}
	});
}

export const isValidLevel = (level: number): level is HeadingLevel => {
	return [1,2,3,4,5,6].includes(level);
}

