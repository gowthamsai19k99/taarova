import { names, loadContent, getUser, shell, footer } from './common.js?v=22';
shell(null);
const [c, user] = await Promise.all([loadContent(), getUser()]);
shell(user);
footer(c.site_settings[0], { places: names(c.destinations) });
