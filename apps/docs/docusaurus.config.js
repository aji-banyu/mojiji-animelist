// @ts-check
import { themes as prismThemes } from 'prism-react-renderer';

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'Mojiji Docs',
  tagline: 'Dokumentasi Teknis, Arsitektur Microservices, API, Database, QA & Deployment Mojiji AnimeList',
  favicon: 'img/favicon.ico',

  url: 'https://docs.mojiji.web.id',
  baseUrl: '/',

  organizationName: 'aji-banyu',
  projectName: 'mojiji-animelist',
  trailingSlash: false,

  onBrokenLinks: 'warn',

  headTags: [
    {
      tagName: 'link',
      attributes: {
        rel: 'preconnect',
        href: 'https://fonts.googleapis.com',
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossorigin: 'anonymous',
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Outfit:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap',
      },
    },
  ],

  i18n: {
    defaultLocale: 'id',
    locales: ['id'],
  },

  markdown: {
    format: 'detect',
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  themes: [
    '@docusaurus/theme-mermaid',
    [
      '@easyops-cn/docusaurus-search-local',
      /** @type {import('@easyops-cn/docusaurus-search-local').PluginOptions} */
      ({
        hashed: true,
        language: ['en'],
        docsDir: '../../docs',
        docsRouteBasePath: '/docs',
        indexBlog: false,
        highlightSearchTermsOnTargetPage: true,
        explicitSearchResultPath: true,
        searchBarShortcutHint: true,
        searchBarPosition: 'left',
      }),
    ],
  ],

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          path: '../../docs',
          routeBasePath: 'docs',
          sidebarPath: './sidebars.js',
          exclude: ['assets/**', '**/*.docx', '**/*.csv', '**/.gitkeep'],
          editUrl: 'https://github.com/aji-banyu/mojiji-animelist/edit/main/docs/',
          breadcrumbs: true,
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      colorMode: {
        defaultMode: 'dark',
        disableSwitch: false,
        respectPrefersColorScheme: true,
      },
      docs: {
        sidebar: {
          hideable: false,
          autoCollapseCategories: true,
        },
      },
      tableOfContents: {
        minHeadingLevel: 2,
        maxHeadingLevel: 3,
      },
      navbar: {
        title: 'Mojiji',
        logo: {
          alt: 'Mojiji Logo',
          src: 'img/logo_mojiji.png',
          width: 40,
          height: 24,
        },
        items: [
          {
            to: '/docs/deployment/release-notes',
            label: 'v1.2.0',
            position: 'left',
            className: 'mj-nav-version',
          },
          {
            type: 'search',
            position: 'left',
          },
          {
            to: '/docs/prd',
            label: 'Dokumentasi',
            position: 'right',
            activeBaseRegex: '^/docs/(prd|architecture|ui-ux)',
          },
          {
            to: '/docs/api',
            label: 'API & DB',
            position: 'right',
            activeBaseRegex: '^/docs/(api|database)',
          },
          {
            to: '/docs/deployment',
            label: 'Deployment',
            position: 'right',
            activeBaseRegex: '^/docs/(deployment|qa)',
          },
          {
            href: 'https://mojiji.web.id',
            label: 'Live App',
            position: 'right',
            className: 'mj-nav-ext',
          },
          {
            href: 'https://github.com/aji-banyu/mojiji-animelist',
            position: 'right',
            className: 'mj-nav-github',
            'aria-label': 'Repositori GitHub Mojiji AnimeList',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Produk & Arsitektur',
            items: [
              { label: 'PRD & Plan vs Actual', to: '/docs/prd' },
              { label: 'Ringkasan Arsitektur', to: '/docs/architecture/ringkasan-arsitektur' },
              { label: 'Keputusan Teknis (ADR)', to: '/docs/architecture/keputusan' },
              { label: 'Design System & UI/UX', to: '/docs/ui-ux/design-tokens' },
            ],
          },
          {
            title: 'Referensi & Operasional',
            items: [
              { label: 'Kontrak API', to: '/docs/api' },
              { label: 'Kamus Data & Migrasi', to: '/docs/database/kamus-data' },
              { label: 'Runbook & Deployment', to: '/docs/deployment/runbook' },
              { label: 'Laporan QA Final', to: '/docs/qa/laporan-qa-final' },
            ],
          },
          {
            title: 'Ekosistem Mojiji',
            items: [
              { label: 'Production (mojiji.web.id)', href: 'https://mojiji.web.id' },
              { label: 'Staging (staging.mojiji.web.id)', href: 'https://staging.mojiji.web.id' },
              { label: 'Catatan Rilis v1.2.0', to: '/docs/deployment/release-notes' },
              { label: 'GitHub Repository', href: 'https://github.com/aji-banyu/mojiji-animelist' },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} Tim Pengembang Mojiji AnimeList.`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.oneDark,
        additionalLanguages: ['bash', 'sql', 'nginx', 'yaml', 'json'],
      },
      mermaid: {
        theme: { light: 'neutral', dark: 'dark' },
      },
    }),
};

export default config;
