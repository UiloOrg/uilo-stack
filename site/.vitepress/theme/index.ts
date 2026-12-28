import SharedTheme from '@uilo/docs-theme/theme';

import StackHome from './components/StackHome.vue';

export default {
  ...SharedTheme,
  enhanceApp(context) {
    SharedTheme.enhanceApp?.(context);
    context.app.component('StackHome', StackHome);
  },
};
