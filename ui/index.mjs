// C10: shared entry point for v2 screens. Importing has no side effects.
export {bindGameDialog} from './game-dialog.mjs';
export {createGameIcon,iconReference,ICON_NAMES} from './game-icons.mjs';
export {playerCardView} from './player-card-view.mjs';
export {createThemeController,normalizeTheme,THEME_KEY} from './theme-controller.mjs';
export {classifyViewport} from './viewport-layout.mjs';
export {createUiGateway,projectView,LEGACY_ROUTES} from './game-gateway.mjs';
export {createGameTabs} from './game-tabs.mjs';
