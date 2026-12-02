import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeLinkedInPage } from '../src/components/helpers/form-validator.ts'

const accepted: [string, string][] = [
  ['https://www.linkedin.com/company/codecave/', 'https://www.linkedin.com/company/codecave/'],
  ['https://linkedin.com/company/codecave', 'https://www.linkedin.com/company/codecave/'],
  ['http://www.linkedin.com/company/codecave', 'https://www.linkedin.com/company/codecave/'],
  ['www.linkedin.com/company/codecave', 'https://www.linkedin.com/company/codecave/'],
  ['linkedin.com/company/codecave', 'https://www.linkedin.com/company/codecave/'],
  ['  https://www.linkedin.com/company/codecave/  ', 'https://www.linkedin.com/company/codecave/'],
  ['HTTPS://WWW.LINKEDIN.COM/COMPANY/codecave', 'https://www.linkedin.com/company/codecave/'],
  ['https://www.linkedin.com/company/codecave/about/', 'https://www.linkedin.com/company/codecave/'],
  ['https://www.linkedin.com/company/codecave?trk=feed#top', 'https://www.linkedin.com/company/codecave/'],
  ['https://de.linkedin.com/company/codecave', 'https://www.linkedin.com/company/codecave/'],
  ['https://www.linkedin.com/in/john-doe', 'https://www.linkedin.com/in/john-doe/'],
  ['linkedin.com/in/john-doe/', 'https://www.linkedin.com/in/john-doe/'],
  ['https://www.linkedin.com/school/mit/', 'https://www.linkedin.com/school/mit/'],
  ['https://www.linkedin.com/showcase/codecave-labs', 'https://www.linkedin.com/showcase/codecave-labs/'],
]

const rejected = [
  '',
  '   ',
  'codecave',
  'https://www.linkedin.com',
  'https://www.linkedin.com/',
  'https://www.linkedin.com/feed/',
  'https://www.linkedin.com/jobs/view/123',
  'https://www.linkedin.com/company/',
  'https://www.linkedin.com/ hello world',
  'https://www.linkedin.com/company/code cave',
  'https://lnkd.in/abc',
  'https://evil.com/?linkedin.com/company/x',
  'https://www.linkedin.com.evil.com/company/x',
  'https://notlinkedin.com/company/x',
  'ftp://www.linkedin.com/company/x',
  'javascript:alert(1)//linkedin.com/company/x',
]

for (const [input, expected] of accepted) {
  test(`accepts ${JSON.stringify(input)}`, () => {
    assert.equal(normalizeLinkedInPage(input), expected)
  })
}

for (const input of rejected) {
  test(`rejects ${JSON.stringify(input)}`, () => {
    assert.equal(normalizeLinkedInPage(input), null)
  })
}

test('rejects null', () => {
  assert.equal(normalizeLinkedInPage(null), null)
})
