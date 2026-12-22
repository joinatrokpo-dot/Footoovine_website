import * as migration_20261207_132735_init from './20261207_132735_init';
import * as migration_20261207_140501_categories_media_settings from './20261207_140501_categories_media_settings';
import * as migration_20261207_144552_articles_notifications from './20261207_144552_articles_notifications';
import * as migration_20261207_145104_orders from './20261207_145104_orders';
import * as migration_20261207_152058_return_timers from './20261207_152058_return_timers';
import * as migration_20261207_161405_claims_payouts from './20261207_161405_claims_payouts';
import * as migration_20261207_215554_seller_reports from './20261207_215554_seller_reports';
import * as migration_20261207_220316_payout_mobile_money from './20261207_220316_payout_mobile_money';
import * as migration_20261208_142057_media_public from './20261208_142057_media_public';
import * as migration_20261208_212244_favorites from './20261208_212244_favorites';
import * as migration_20261208_232835_article_audience_optional_description from './20261208_232835_article_audience_optional_description';
import * as migration_20261208_233955_condition_seconde_vie from './20261208_233955_condition_seconde_vie';
import * as migration_20261209_103607_media_object_key from './20261209_103607_media_object_key';
import * as migration_20261210_105116_logins from './20261210_105116_logins';
import * as migration_20261210_111238_identity_listing_photo from './20261210_111238_identity_listing_photo';
import * as migration_20261215_223010_push_subscriptions from './20261215_223010_push_subscriptions';
import * as migration_20261220_170128_payouts_paid_by_hand from './20261220_170128_payouts_paid_by_hand';
import * as migration_20261221_104116_pepites_du_mois from './20261221_104116_pepites_du_mois';
import * as migration_20261221_110824_seller_agreement from './20261221_110824_seller_agreement';
import * as migration_20261221_113428_contracts from './20261221_113428_contracts';
import * as migration_20261221_120000_clothing_categories from './20261221_120000_clothing_categories';
import * as migration_20261221_143609_seller_send_reminders from './20261221_143609_seller_send_reminders';
import * as migration_20261221_154745_commission_20 from './20261221_154745_commission_20';
import * as migration_20261222_110702_seller_birth_date from './20261222_110702_seller_birth_date';
import * as migration_20261222_142042_admin_actions from './20261222_142042_admin_actions';

export const migrations = [
  {
    up: migration_20261207_132735_init.up,
    down: migration_20261207_132735_init.down,
    name: '20261207_132735_init',
  },
  {
    up: migration_20261207_140501_categories_media_settings.up,
    down: migration_20261207_140501_categories_media_settings.down,
    name: '20261207_140501_categories_media_settings',
  },
  {
    up: migration_20261207_144552_articles_notifications.up,
    down: migration_20261207_144552_articles_notifications.down,
    name: '20261207_144552_articles_notifications',
  },
  {
    up: migration_20261207_145104_orders.up,
    down: migration_20261207_145104_orders.down,
    name: '20261207_145104_orders',
  },
  {
    up: migration_20261207_152058_return_timers.up,
    down: migration_20261207_152058_return_timers.down,
    name: '20261207_152058_return_timers',
  },
  {
    up: migration_20261207_161405_claims_payouts.up,
    down: migration_20261207_161405_claims_payouts.down,
    name: '20261207_161405_claims_payouts',
  },
  {
    up: migration_20261207_215554_seller_reports.up,
    down: migration_20261207_215554_seller_reports.down,
    name: '20261207_215554_seller_reports',
  },
  {
    up: migration_20261207_220316_payout_mobile_money.up,
    down: migration_20261207_220316_payout_mobile_money.down,
    name: '20261207_220316_payout_mobile_money',
  },
  {
    up: migration_20261208_142057_media_public.up,
    down: migration_20261208_142057_media_public.down,
    name: '20261208_142057_media_public',
  },
  {
    up: migration_20261208_212244_favorites.up,
    down: migration_20261208_212244_favorites.down,
    name: '20261208_212244_favorites',
  },
  {
    up: migration_20261208_232835_article_audience_optional_description.up,
    down: migration_20261208_232835_article_audience_optional_description.down,
    name: '20261208_232835_article_audience_optional_description',
  },
  {
    up: migration_20261208_233955_condition_seconde_vie.up,
    down: migration_20261208_233955_condition_seconde_vie.down,
    name: '20261208_233955_condition_seconde_vie',
  },
  {
    up: migration_20261209_103607_media_object_key.up,
    down: migration_20261209_103607_media_object_key.down,
    name: '20261209_103607_media_object_key',
  },
  {
    up: migration_20261210_105116_logins.up,
    down: migration_20261210_105116_logins.down,
    name: '20261210_105116_logins',
  },
  {
    up: migration_20261210_111238_identity_listing_photo.up,
    down: migration_20261210_111238_identity_listing_photo.down,
    name: '20261210_111238_identity_listing_photo',
  },
  {
    up: migration_20261215_223010_push_subscriptions.up,
    down: migration_20261215_223010_push_subscriptions.down,
    name: '20261215_223010_push_subscriptions',
  },
  {
    up: migration_20261220_170128_payouts_paid_by_hand.up,
    down: migration_20261220_170128_payouts_paid_by_hand.down,
    name: '20261220_170128_payouts_paid_by_hand',
  },
  {
    up: migration_20261221_104116_pepites_du_mois.up,
    down: migration_20261221_104116_pepites_du_mois.down,
    name: '20261221_104116_pepites_du_mois',
  },
  {
    up: migration_20261221_110824_seller_agreement.up,
    down: migration_20261221_110824_seller_agreement.down,
    name: '20261221_110824_seller_agreement',
  },
  {
    up: migration_20261221_113428_contracts.up,
    down: migration_20261221_113428_contracts.down,
    name: '20261221_113428_contracts',
  },
  {
    up: migration_20261221_120000_clothing_categories.up,
    down: migration_20261221_120000_clothing_categories.down,
    name: '20261221_120000_clothing_categories',
  },
  {
    up: migration_20261221_143609_seller_send_reminders.up,
    down: migration_20261221_143609_seller_send_reminders.down,
    name: '20261221_143609_seller_send_reminders',
  },
  {
    up: migration_20261221_154745_commission_20.up,
    down: migration_20261221_154745_commission_20.down,
    name: '20261221_154745_commission_20',
  },
  {
    up: migration_20261222_110702_seller_birth_date.up,
    down: migration_20261222_110702_seller_birth_date.down,
    name: '20261222_110702_seller_birth_date',
  },
  {
    up: migration_20261222_142042_admin_actions.up,
    down: migration_20261222_142042_admin_actions.down,
    name: '20261222_142042_admin_actions'
  },
];
