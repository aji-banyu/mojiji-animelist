import React from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';

const rolePaths = [
  { role: 'Frontend', dest: 'Catatan Teknis & Panduan Web', to: '/docs/architecture/frontend-technical-notes' },
  { role: 'Backend', dest: 'Kontrak API & Microservices', to: '/docs/api' },
  { role: 'Database (DBA)', dest: 'Kamus Data & Migrasi', to: '/docs/database/kamus-data' },
  { role: 'DevOps', dest: 'Panduan VPS, CI/CD & Runbook', to: '/docs/deployment' },
  { role: 'Quality Assurance', dest: 'Laporan QA Final & Evidence', to: '/docs/qa/laporan-qa-final' },
  { role: 'UI/UX Designer', dest: 'Design Tokens & User Flow', to: '/docs/ui-ux/design-tokens' },
];

const corePillars = [
  {
    kicker: '01 / PRODUK',
    title: 'PRD, Plan vs Actual & Retrospektif',
    description:
      'Spesifikasi 11 User Story, Acceptance Criteria MVP hingga Final Sprint, retrospektif lintas-peran, dan arsip 237 tiket Kanban.',
    to: '/docs/prd',
  },
  {
    kicker: '02 / ARSITEKTUR',
    title: 'Topologi Microservices & Keputusan Teknis',
    description:
      'Alasan pemilihan 6 service Express, Next.js static export, isolasi jaringan Docker Production, dan strategi cache Upstash Redis.',
    to: '/docs/architecture/ringkasan-arsitektur',
  },
  {
    kicker: '03 / UI & DESAIN',
    title: 'Design System, Token Warna & Alur Pengguna',
    description:
      'Panduan gaya antarmuka, token tema gelap/terang, spesifikasi komponen, dan peta alur interaksi utama Mojiji.',
    to: '/docs/ui-ux/design-tokens',
  },
];

const referenceDocs = [
  {
    title: 'API & Microservices',
    description: 'Kontrak endpoint auth, katalog Tenrai, watchlist tracker, komentar, dan pengingat web push.',
    meta: '11 dok',
    to: '/docs/api',
  },
  {
    title: 'Basis Data & Migrasi',
    description: 'Isolasi multi-schema PostgreSQL (Supabase), aturan migrasi Dbmate 001-008, indeks, dan ekspor data.',
    meta: '18 dok',
    to: '/docs/database/kamus-data',
  },
  {
    title: 'Infrastruktur, CI/CD & Runbook',
    description: 'Konfigurasi VPS 2 GB RAM, Caddy HTTPS, auto-rollback, audit keamanan, dan catatan rilis v1.2.0.',
    meta: '18 dok',
    to: '/docs/deployment',
  },
  {
    title: 'Quality Assurance & Test Evidence',
    description: 'Verifikasi 11/11 User Story, 7/7 NFR, benchmark cache < 300 ms, dan bukti regression Postman.',
    meta: '42 dok',
    to: '/docs/qa/laporan-qa-final',
  },
];

export default function Home() {
  return (
    <Layout
      title="Portal Dokumentasi"
      description="Dokumentasi teknis terpadu proyek Mojiji AnimeList (PRD, Arsitektur, API, Database, Deployment, QA, UI/UX)."
    >
      <header className="mj-home-hero">
        <div className="container">
          <div className="mj-home-hero-grid">
            <div>
              <div className="mj-home-mark">
                <span className="mj-home-mark-text">docs.mojiji.web.id · rilis v1.2.0</span>
              </div>
              <h1 className="mj-home-title">Dokumentasi Teknis Mojiji AnimeList</h1>
              <p className="mj-home-lead">
                Referensi resmi arsitektur 6 microservices Express, frontend statis Next.js,
                basis data multi-schema PostgreSQL, dan operasional produksi pada satu VPS 2 GB RAM.
              </p>
              <div className="mj-home-actions">
                <Link className="button button--primary button--lg" to="/docs/prd">
                  Buka Panduan PRD
                </Link>
                <Link className="button button--secondary button--lg" to="/docs/deployment/architecture">
                  Lihat Arsitektur VPS
                </Link>
                <a
                  className="button button--outline button--secondary button--lg"
                  href="https://mojiji.web.id"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Buka Aplikasi Live
                </a>
              </div>
              <div className="mj-home-facts">
                <span><strong>13 kontainer</strong> (~257 MiB RAM)</span>
                <span><strong>11/11</strong> User Story lulus QA</span>
                <span><strong>257 ms</strong> pencarian ter-cache</span>
              </div>
            </div>

            <aside className="mj-role-panel" aria-label="Dokumentasi per peran tim">
              <div className="mj-role-panel-header">
                <h2 className="mj-role-panel-title">Dokumentasi per Peran</h2>
                <span className="mj-role-panel-count">6 peran tim</span>
              </div>
              <ul className="mj-role-list">
                {rolePaths.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="mj-role-link">
                      <span className="mj-role-name">{item.role}</span>
                      <span className="mj-role-dest">{item.dest}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </div>
      </header>

      <main>
        <section className="mj-home-section">
          <div className="container">
            <h2 className="mj-section-heading">Fondasi Produk &amp; Arsitektur</h2>
            <p className="mj-section-sub">
              Gambaran menyeluruh kebutuhan produk, keputusan arsitektur, dan sistem desain antarmuka.
            </p>
            <div className="mj-pillars-grid">
              {corePillars.map((item) => (
                <Link key={item.to} to={item.to} className="mj-pillar">
                  <span className="mj-pillar-kicker">{item.kicker}</span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="mj-home-section">
          <div className="container">
            <h2 className="mj-section-heading">Referensi Teknis &amp; Operasional</h2>
            <p className="mj-section-sub">
              Kontrak API, skema database, SOP server, serta laporan verifikasi kualitas produksi.
            </p>
            <div className="mj-index-list">
              {referenceDocs.map((item) => (
                <Link key={item.to} to={item.to} className="mj-index-row">
                  <div>
                    <div className="mj-index-title">{item.title}</div>
                    <p className="mj-index-desc">{item.description}</p>
                  </div>
                  <span className="mj-index-meta">{item.meta}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
