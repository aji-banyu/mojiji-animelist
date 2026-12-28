import React from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';

const sections = [
  {
    tag: 'PRD & Evaluasi',
    title: 'Product Requirement & Plan vs Actual',
    description: 'Spesifikasi 11 User Story, Acceptance Criteria, evaluasi Plan vs Actual, retrospektif tim, dan arsip Kanban.',
    to: '/docs/prd',
  },
  {
    tag: 'Arsitektur',
    title: 'Arsitektur & Keputusan Teknis (ADR)',
    description: 'Topologi 6 microservices Express, Next.js static export, isolasi jaringan Docker, dan pelajaran teknis tim.',
    to: '/docs/architecture/ringkasan-arsitektur',
  },
  {
    tag: 'API',
    title: 'Kontrak API & Pengujian Endpoint',
    description: 'Kontrak REST API, payload auth/tracker/komentar/reminder, keamanan gateway, dan verifikasi Production.',
    to: '/docs/api/api-contract-mvp',
  },
  {
    tag: 'Database',
    title: 'Kamus Data & Migrasi Multi-Schema',
    description: 'Desain schema per service PostgreSQL (Supabase), aturan migrasi Dbmate, indeks, seed demo, dan ekspor data.',
    to: '/docs/database/kamus-data',
  },
  {
    tag: 'Deployment',
    title: 'Infrastruktur VPS, CI/CD & Runbook',
    description: 'Setup VPS 2 GB RAM, Caddy HTTPS, pengukuran RAM 13 kontainer, pipeline zero-build, rollback, dan catatan rilis v1.2.0.',
    to: '/docs/deployment/architecture',
  },
  {
    tag: 'Quality Assurance',
    title: 'Laporan QA Final & Test Evidence',
    description: 'Skenario uji MVP & Sprint 2, benchmark cache < 300 ms, koleksi regression Postman, dan bukti verifikasi AC/NFR.',
    to: '/docs/qa/laporan-qa-final',
  },
  {
    tag: 'UI/UX',
    title: 'Design System & User Flow',
    description: 'Style guide, design tokens tema gelap/terang, spesifikasi komponen, dan alur interaksi pengguna.',
    to: '/docs/ui-ux/design-tokens',
  },
];

export default function Home() {
  return (
    <Layout
      title="Portal Dokumentasi"
      description="Dokumentasi teknis terpadu proyek Mojiji AnimeList (Microservices, API, Database, Deployment, QA, PRD, UI/UX)."
    >
      <header className="mojiji-hero">
        <div className="container">
          <div className="mojiji-hero-badge">v1.2.0 Final Product · Docs-as-Code</div>
          <h1 className="mojiji-hero-title">Dokumentasi Teknis Mojiji AnimeList</h1>
          <p className="mojiji-hero-subtitle">
            Sumber dokumentasi terpadu untuk arsitektur 6 microservices Express, Next.js static export,
            basis data multi-schema PostgreSQL, operasional VPS 2 GB RAM, dan verifikasi QA.
          </p>
          <div className="mojiji-actions">
            <Link className="button button--primary button--lg" to="/docs/prd">
              Mulai Membaca
            </Link>
            <Link className="button button--secondary button--lg" to="/docs/deployment/release-notes">
              Catatan Rilis v1.2.0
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
        </div>
      </header>

      <main className="mojiji-grid-section">
        <div className="container">
          <div className="mojiji-grid">
            {sections.map((item) => (
              <Link key={item.to} to={item.to} className="mojiji-card">
                <span className="mojiji-card-tag">{item.tag}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </Layout>
  );
}
