import * as migration_20261207_132735_init from './20261207_132735_init';

export const migrations = [
  {
    up: migration_20261207_132735_init.up,
    down: migration_20261207_132735_init.down,
    name: '20261207_132735_init'
  },
];
