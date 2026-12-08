import {
	EditorState,
	Range,
	StateField,
} from '@codemirror/state';
import {
	EditorView,
	DecorationSet,
	Decoration,
} from '@codemirror/view';
import {HatWidget, isValidLevel} from './hat';
import {syntaxTree} from '@codemirror/language';
import Hats from './main';

interface HatDecorationValue {
	tree: ReturnType<typeof syntaxTree>;
	decorations: DecorationSet;
}

export const createHatDecorationField = (plugin: Hats) => {
	const buildDecorations = (state: EditorState): HatDecorationValue => {
		const tree = syntaxTree(state);
		const widgets: Range<Decoration>[] = [];
		tree.iterate({
			enter: (node) => {
				if (node.type.name.startsWith('HyperMD-header')) {
					const raw = state.doc.sliceString(node.from, node.to);
					const heading = raw
						.replace(/^#{1,6}\s*/, "")
						.replace(/\s+#+\s*$/, "")
						.trim();

					const matches = /-(?<level>[123456])/m.exec(node.type.name);
					const level = parseInt(matches?.groups?.level ?? '0', 10);
					if (!isValidLevel(level)) {
						return;
					}
					const hat = Decoration.widget({
						widget: new HatWidget(plugin, level, heading || ''),
						side: 100,
					});
					widgets.push(hat.range(node.from));
				}
			},
		});
		return {tree, decorations: Decoration.set(widgets, true)};
	};

	return StateField.define<HatDecorationValue>({
		create: buildDecorations,
		update(value, transaction) {
			const tree = syntaxTree(transaction.state);
			return transaction.docChanged || tree !== value.tree
				? buildDecorations(transaction.state)
				: value;
		},
		provide: (field) => EditorView.decorations.from(field, (value) => value.decorations),
	});
}

