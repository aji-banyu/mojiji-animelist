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

  themes: ['@docusaurus/theme-mermaid'],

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
      navbar: {
        title: 'Mojiji Docs',
        logo: {
          alt: 'Mojiji Logo',
          src: 'img/logo_mojiji.png',
        },
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'docsSidebar',
            position: 'left',
            label: 'Dokumentasi',
          },
          {
            to: '/docs/prd',
            label: 'PRD',
            position: 'left',
          },
          {
            to: '/docs/deployment/architecture',
            label: 'Deployment',
            position: 'left',
          },
          {
            to: '/docs/api/api-contract-mvp',
            label: 'API',
            position: 'left',
          },
          {
            to: '/docs/qa/laporan-qa-final',
            label: 'QA Final',
            position: 'left',
          },
          {
            href: 'https://mojiji.web.id',
            label: 'Live App',
            position: 'right',
          },
          {
            href: 'https://github.com/aji-banyu/mojiji-animelist',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Dokumentasi Utama',
            items: [
              { label: 'PRD & Plan vs Actual', to: '/docs/prd' },
              { label: 'Arsitektur Sistem', to: '/docs/architecture/ringkasan-arsitektur' },
              { label: 'Kontrak API', to: '/docs/api/api-contract-mvp' },
              { label: 'Kamus Data & Migrasi', to: '/docs/database/kamus-data' },
            ],
          },
          {
            title: 'Operasional & Kualitas',
            items: [
              { label: 'Deployment & Runbook', to: '/docs/deployment/runbook' },
              { label: 'Catatan Rilis (v1.2.0)', to: '/docs/deployment/release-notes' },
              { label: 'Laporan QA Final', to: '/docs/qa/laporan-qa-final' },
              { label: 'Retrospektif & Arsip Kanban', to: '/docs/prd/retrospektif-dan-arsip-kanban' },
            ],
          },
          {
            title: 'Lingkungan & Repositori',
            items: [
              { label: 'Production (mojiji.web.id)', href: 'https://mojiji.web.id' },
              { label: 'Staging (staging.mojiji.web.id)', href: 'https://staging.mojiji.web.id' },
              { label: 'GitHub Repository', href: 'https://github.com/aji-banyu/mojiji-animelist' },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} Tim Pengembang Mojiji AnimeList. Dibangun dengan Docusaurus.`,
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
