import { App, PluginSettingTab, Setting } from 'obsidian';
import Hats from './main';

/** The settings this plugin saves. */
export interface HatSettings {
	/** An example text setting. */
	mySetting: string;
}

/** The value of each setting until the user changes it. */
export const DEFAULT_SETTINGS: HatSettings = {
	mySetting: 'default',
};

/** The plugin's tab in the Obsidian settings window. */
export class HatSettingsTab extends PluginSettingTab {
	plugin: Hats;

	constructor(app: App, plugin: Hats) {
		super(app, plugin);
		this.plugin = plugin;
	}

	/** Builds the tab's content each time the user opens it. */
	display(): void {
		const { containerEl } = this;

		containerEl.empty();

		new Setting(containerEl)
			.setName('Color')
			.setDesc("It's a secret")
			.addText((text) =>
				text
					.setPlaceholder('Enter your secret')
					.setValue(this.plugin.settings.mySetting)
					.onChange(async (value) => {
						this.plugin.settings.mySetting = value;
						await this.plugin.saveSettings();
					}),
			);
	}
}
