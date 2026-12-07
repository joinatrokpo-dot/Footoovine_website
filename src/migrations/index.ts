import * as migration_20261207_132735_init from './20261207_132735_init';
import * as migration_20261207_140501_categories_media_settings from './20261207_140501_categories_media_settings';

export const migrations = [
  {
    up: migration_20261207_132735_init.up,
    down: migration_20261207_132735_init.down,
    name: '20261207_132735_init',
  },
  {
    up: migration_20261207_140501_categories_media_settings.up,
    down: migration_20261207_140501_categories_media_settings.down,
    name: '20261207_140501_categories_media_settings'
  },
];
