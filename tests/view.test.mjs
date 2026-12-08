import assert from 'node:assert/strict';
import {after, test} from 'node:test';
import {build} from 'esbuild';
import {mkdtemp, rm} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {EditorState, StateEffect} from '@codemirror/state';
import {ensureSyntaxTree, StreamLanguage} from '@codemirror/language';
import {EditorView} from '@codemirror/view';
import {tags} from '@lezer/highlight';

const testDirectory = dirname(fileURLToPath(import.meta.url));
const buildDirectory = await mkdtemp(join(testDirectory, '.generated-'));
const compiledViewPath = join(buildDirectory, 'view.js');

await build({
	entryPoints: [join(testDirectory, '../src/view.ts')],
	bundle: true,
	packages: 'external',
	platform: 'node',
	format: 'esm',
	outfile: compiledViewPath,
});

// The bundle is generated in a new local directory for this test run.
// eslint-disable-next-line no-unsanitized/method -- This imports only the local esbuild output created above.
const {hatDecorationField} = await import(pathToFileURL(compiledViewPath).href);

after(async () => {
	await rm(buildDirectory, {recursive: true, force: true});
});

const makeHeadingLanguage = (recognizedLevels = new Set([1, 2, 3, 4, 5, 6])) =>
	StreamLanguage.define({
		tokenTable: Object.fromEntries(
			[1, 2, 3, 4, 5, 6].map((level) => [`HyperMD-header-${level}`, tags.heading]),
		),
		startState: () => ({}),
		token(stream) {
			if (!stream.sol()) {
				stream.skipToEnd();
				return null;
			}

			const match = stream.match(/^(#{1,6})\s+/);
			if (!match) {
				stream.skipToEnd();
				return null;
			}

			stream.skipToEnd();
			const level = match[1].length;
			return recognizedLevels.has(level) ? `HyperMD-header-${level}` : null;
		},
	});

const createState = (doc, language = makeHeadingLanguage()) => {
	const state = EditorState.create({
		doc,
		extensions: [language.extension],
	});
	ensureSyntaxTree(state, state.doc.length);
	return state.update({effects: StateEffect.appendConfig.of(hatDecorationField)}).state;
};

const parseAndRefresh = (state) => {
	ensureSyntaxTree(state, state.doc.length);
	return state.update({selection: state.selection}).state;
};

const decorationRanges = (state) => {
	const ranges = [];
	for (const decorations of state.facet(EditorView.decorations)) {
		if (typeof decorations === 'function') {
			continue;
		}
		decorations.between(0, state.doc.length, (from, to, value) => {
			ranges.push({from, to, value});
		});
	}
	return ranges;
};

test('creates a widget for each recognized heading level and ignores other lines', () => {
	const state = createState('# One\n## Two\n### Three\n#### Four\n##### Five\n###### Six\nPlain text');
	const ranges = decorationRanges(state);

	assert.deepEqual(ranges.map(({value}) => value.spec.widget.level), [1, 2, 3, 4, 5, 6]);
	assert.deepEqual(ranges.map(({from}) => from), [0, 6, 13, 23, 33, 44]);
});

test('provides direct zero-length widgets at line starts, never across line breaks', () => {
	const state = createState('## Heading\nPlain text\n# Final');
	const decorations = state.facet(EditorView.decorations);
	const ranges = decorationRanges(state);

	assert.equal(decorations.length, 1);
	assert.notEqual(typeof decorations[0], 'function');
	assert.deepEqual(ranges.map(({from, to}) => [from, to]), [[0, 0], [22, 22]]);
	for (const {from, to} of ranges) {
		assert.equal(from, to);
		assert.equal(from, state.doc.lineAt(from).from);
		assert.ok(from <= state.doc.lineAt(from).to);
	}
});

test('rebuilds widgets after document edits', () => {
	let state = createState('plain text');
	assert.equal(decorationRanges(state).length, 0);

	state = state.update({changes: {from: 0, to: state.doc.length, insert: '### Added'}}).state;
	state = parseAndRefresh(state);
	assert.deepEqual(decorationRanges(state).map(({value}) => value.spec.widget.level), [3]);
});

test('rebuilds widgets when the syntax tree changes without a document edit', () => {
	const plainLanguage = makeHeadingLanguage(new Set());
	const headingLanguage = makeHeadingLanguage();
	let state = createState('# Parsed heading', plainLanguage);
	assert.equal(decorationRanges(state).length, 0);

	state = state.update({
		effects: StateEffect.reconfigure.of([headingLanguage.extension, hatDecorationField]),
	}).state;
	state = parseAndRefresh(state);
	assert.deepEqual(decorationRanges(state).map(({value}) => value.spec.widget.level), [1]);
});