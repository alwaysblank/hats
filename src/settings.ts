import {App, Modal, PluginSettingTab, Setting, SettingDefinitionItem} from 'obsidian';
import Hats from './main';

/** The settings this plugin saves. */
export interface HatSettings {
	/** An example text setting. */
	glyphset: string;
	custom: Array<{glyph: string, matcher: string, isRegex: boolean}>;
}

/** The value of each setting until the user changes it. */
export const DEFAULT_SETTINGS: HatSettings = {
	glyphset: 'dots',
	custom: [],
};

export class AddCustomHeadingMatcher extends Modal {
	constructor(app: App, onSubmit: (result: {glyph: string, matcher: string, isRegex: boolean}) => void) {
		super(app);

		let matcher = '';
		let glyph = '';
		let isRegex = false;
		new Setting(this.contentEl)
			.setName('Search')
			.addToggle(t => {
				t.setTooltip('Is regex')
				t.setValue(false)
			})
			.setDesc('If checked, the header content will be treated as a regex. Otherwise, it will match (case-insensitive) against the full string.')
			.addText((text) =>
				text.onChange((value) => {
					matcher = value;
			}));

		new Setting(this.contentEl)
			.setName('Glyph')
			.addText((text) =>
				text.onChange((value) => {
					glyph = value;
				}));


		new Setting(this.contentEl)
			.addButton((btn) =>
				btn
					.setButtonText('Submit')
					.setCta()
					.onClick(() => {
						this.close();
						onSubmit({glyph, matcher, isRegex});
					}));
	}
}

/** The plugin's tab in the Obsidian settings window. */
export class HatSettingsTab extends PluginSettingTab {
	plugin: Hats;

	constructor(app: App, plugin: Hats) {
		super(app, plugin);
		this.plugin = plugin;
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		const values: HatSettings['custom'] = this.plugin.settings.custom ?? [];

		const openAddForm = () => {
			new AddCustomHeadingMatcher(this.app, (entry) => {
				values.push(entry);
				this.plugin.settings.custom = values;
				void this.plugin.saveData(this.plugin.settings);
				this.update();
			}).open();
		};

		return [
			{
				name: 'Level Glyphset',
				desc: 'The set of glyphs used to represent heading levels (1-6).',
				control: {
					type: 'dropdown',
					key: 'glyphset',
					defaultValue: 'dots',
					options: { dots: 'Dots', rods: 'Bars' },
				},
			},
			{
				type: 'page',
				name: 'Custom Headings',
				desc: 'Define your own heading matchers and corresponding glyphs.',
				items: [
					{
						type: 'list',
						heading: 'Custom matchers',
						emptyState: 'No custom heading glyphs defined.',
						addItem: {
							name: 'Add matcher',
							action: () => openAddForm(),
						},
						onReorder: async (oldIndex: number, newIndex: number) => {
							let matchers = this.plugin.settings.custom;
							let [moved] = matchers.splice(oldIndex, 1);
							if ('undefined' === typeof moved) {
								return;
							}
							matchers.splice(newIndex, 0, moved);
							await this.plugin.saveData(this.plugin.settings);
						},
						onDelete: async (idx: number) => {
							this.plugin.settings.custom.splice(idx, 1);
							await this.plugin.saveData(this.plugin.settings);
							this.update();
						},
						items: this.plugin.settings.custom.map(({glyph, matcher}) => ({
							name: `${matcher} / ${glyph}`,
							searchable: false,
						})),
					}
				]
			}
		];
	}
}
