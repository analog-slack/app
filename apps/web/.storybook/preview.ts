import '@fontsource-variable/geologica';
import '@fontsource-variable/golos-text';
import '../src/app/globals.css';

import type { Preview } from '@storybook/nextjs-vite';
import { createElement, useLayoutEffect } from 'react';

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Тема Taskroom',
      toolbar: {
        icon: 'contrast',
        items: [
          { value: 'light', title: 'Светлая' },
          { value: 'dark', title: 'Тёмная' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'light' },
  parameters: {
    options: {
      storySort: {
        order: [
          'Shared',
          [
            'Overview',
            'Foundations',
            'Actions',
            'Forms',
            'Navigation',
            'Data',
            'Feedback',
            'Brand',
          ],
        ],
      },
    },
    nextjs: { appDirectory: true },
    backgrounds: { disable: true },
    controls: { expanded: true },
  },
  decorators: [
    function Theme(Story, { globals }) {
      useLayoutEffect(() => {
        document.documentElement.classList.toggle('dark', globals.theme === 'dark');
      }, [globals.theme]);
      return createElement(Story);
    },
  ],
};
export default preview;
