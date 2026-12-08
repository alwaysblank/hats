import {
	Plugin,
} from 'obsidian';
import {
	DEFAULT_SETTINGS,
	HatSettings,
	HatSettingsTab,
} from './settings';
import {createHatDecorationField, hatDecorationField} from './view';
import {getHatElement, HatElementBuilder, isValidLevel} from './hat';

// Remember to rename these classes and interfaces!

/**
 * The plugin's entry point. Obsidian creates one instance of this class
 * when the plugin is enabled and calls {@link Hats.onload}.
 */
export default class Hats extends Plugin {
	/** The current settings, loaded in {@link Hats.onload}. */
	settings!: HatSettings;


	/**
	 * Called when the plugin is enabled. Register commands, views and
	 * event handlers here, so Obsidian can remove them when the plugin
	 * is disabled.
	 */
	async onload() {
		await this.loadSettings();

		// This adds a settings tab so the user can configure various aspects of the plugin
		this.addSettingTab(new HatSettingsTab(this.app, this));

		this.registerEditorExtension([createHatDecorationField(this)]);

		this.registerMarkdownPostProcessor((element, context) => {
			const headings: HTMLHeadingElement[] = element.findAll('h1,h2,h3,h4,h5,h6').filter(e => e.instanceOf(HTMLHeadingElement));


			for (let heading of headings) {
				const level = parseInt(heading.tagName[1] ?? '0', 10);
				if (!isValidLevel(level)) {
					continue;
				}
				const builder = new HatElementBuilder(this, level, heading.innerText || '');
				const toggleEl = heading.find('.collapse-indicator');
				if (toggleEl) {
					toggleEl.after(builder.build());
				} else {
					heading.prepend(builder.build());
				}
			}
		});
	}

	/**
	 * Called when the plugin is disabled. Anything registered with the
	 * `register*` helpers is cleaned up automatically.
	 */
	onunload() {}

	/**
	 * Loads the saved settings, filling in a default for every value that
	 * has not been saved yet.
	 */
	async loadSettings() {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			(await this.loadData()) as Partial<HatSettings>,
		);
	}

	/** Saves the current settings to the plugin's `data.json`. */
	async saveSettings() {
		await this.saveData(this.settings);
	}
}
