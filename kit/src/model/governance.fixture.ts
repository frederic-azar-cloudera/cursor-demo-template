import type { DemoSpec, Governance } from '../types'

/** A small governance section over any sample, for tests. */
export function governanceFixture(spec: DemoSpec): Governance {
  const [a, b] = spec.regions
  return {
    personas: [
      { id: 'analyst', name: { en: 'Analyst', ar: 'محلل' }, clearance: { en: 'Restricted', ar: 'مقيد' }, regionIds: [a.id], unmask: false, source: 'assumed', why: 'Test persona' },
      { id: 'advisor', name: { en: 'Advisor', ar: 'مستشار' }, clearance: { en: 'Executive', ar: 'تنفيذي' }, unmask: true, source: 'assumed', why: 'Test persona' },
    ],
    defaultPersonaId: 'analyst',
    records: {
      label: { en: 'Petitions', ar: 'العرائض' },
      table: 'test.petitions',
      columns: [
        { id: 'nid', label: { en: 'National ID', ar: 'الهوية' }, pii: 'id' },
        { id: 'phone', label: { en: 'Phone', ar: 'الجوال' }, pii: 'phone' },
        { id: 'topic', label: { en: 'Topic', ar: 'الموضوع' } },
      ],
      rows: [
        { id: 'r1', regionId: a.id, at: '07:00', urgency: 'critical', values: { nid: '1098763712', phone: '+966 50 000 0000', topic: { en: 'Water', ar: 'مياه' } }, source: 'assumed', why: 'Synthetic' },
        { id: 'r2', regionId: b.id, at: '08:00', urgency: 'watch', values: { nid: '1012345678', phone: '+966 55 000 0000', topic: { en: 'Roads', ar: 'طرق' } }, source: 'assumed', why: 'Synthetic' },
        { id: 'r3', regionId: a.id, at: '23:00', urgency: 'normal', values: { nid: '1000000001', phone: '+966 56 000 0000', topic: { en: 'Later', ar: 'لاحقاً' } }, source: 'assumed', why: 'Synthetic' },
      ],
    },
    lineage: [{ node: 'stream', label: { en: 'Stream', ar: 'تدفق' }, detail: { en: 'Kafka', ar: 'Kafka' } }],
    policies: [{ id: 'mask', engine: 'ranger', label: { en: 'Mask IDs', ar: 'حجب الهوية' }, text: { en: 'Masks personal fields.', ar: 'تحجب الحقول الشخصية.' } }],
    documents: [{ id: 'd1', ref: { en: 'Directive 1-A', ar: 'التوجيه 1-A' }, title: { en: 'Penalties', ar: 'الغرامات' }, date: '2026-01-05T09:00', excerpt: { en: 'Text.', ar: 'نص.' }, source: 'assumed', why: 'Synthetic' }],
    actions: [{ id: 'escalate', label: { en: 'Escalate {doc.d1}', ar: 'تصعيد {doc.d1}' }, incidentId: spec.incidents[0].id, personaIds: ['advisor'], outcome: { en: 'Escalated', ar: 'تم التصعيد' }, cites: ['d1'], source: 'assumed', why: 'Synthetic' }],
    audit: [{ at: '06:00', personaId: 'advisor', action: { en: 'Opened', ar: 'فتح' }, object: 'test.petitions' }],
  }
}
