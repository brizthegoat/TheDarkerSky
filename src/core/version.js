/* The version is set in one place, at the top of index.html. This only passes it on */
export const VERSION = window.GAME_VERSION;
/* which of the two builds this page is: the test build lives in a folder of that name */
export const BUILD = /\/test\/(index\.html)?$/.test(location.pathname) ? 'test' : 'live';
