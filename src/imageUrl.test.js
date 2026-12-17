import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizeImageUrl } from './imageUrl.js'

const fileId = 'abc123_X-y'
const directImageUrl = `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`

test('normalizes Google Drive image sharing links', () => {
  assert.equal(normalizeImageUrl(`https://drive.google.com/file/d/${fileId}/view?usp=sharing`), directImageUrl)
  assert.equal(normalizeImageUrl(`https://drive.google.com/open?id=${fileId}`), directImageUrl)
  assert.equal(normalizeImageUrl(`https://drive.google.com/uc?export=download&id=${fileId}`), directImageUrl)
  assert.equal(
    normalizeImageUrl('https://drive.google.com/file/d/1ICGxtv_v8qqOzrz2ve0qzw2ylYiH_kP8/view?usp=sharing'),
    'https://drive.google.com/thumbnail?id=1ICGxtv_v8qqOzrz2ve0qzw2ylYiH_kP8&sz=w1600',
  )
})

test('leaves direct image URLs and non-image Drive links unchanged', () => {
  assert.equal(normalizeImageUrl('https://images.example.com/photo.jpg'), 'https://images.example.com/photo.jpg')
  assert.equal(normalizeImageUrl('https://drive.google.com/drive/folders/example'), 'https://drive.google.com/drive/folders/example')
})
