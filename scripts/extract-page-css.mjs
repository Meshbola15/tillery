// Pulls each design page's <style> block into client/src/pages/<Name>.css,
// drops the global resets (kept once in styles/global.css) and scopes the rest
// under the page's root class with native CSS nesting.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const pages = {
  Main: 'overview', Orders: 'orders', Products: 'products', Customers: 'customers',
  Marketing: 'marketing', Reports: 'reports', Analytics: 'analytics', Login: 'login',
  ProductEdit: 'product-edit', ModalCreateOrder: 'create-order', ModalAddProduct: 'add-product',
}
const GLOBAL = /^(body|\*|a\{|a:hover|button,input|button:focus-visible|textarea,select)/
for (const [file, scope] of Object.entries(pages)) {
  const html = readFileSync(join(root, 'design', `${file}.dc.html`), 'utf8')
  const css = html.match(/<helmet>[\s\S]*?<style>([\s\S]*?)<\/style>/)[1]
  const kept = css.split('\n').map((l) => l.trim()).filter((l) => l && !GLOBAL.test(l))
  const out = `/* Generated from design/${file}.dc.html by scripts/extract-page-css.mjs */\n.pg-${scope} {\n${kept.map((l) => '  ' + l).join('\n')}\n}\n`
  const name = file === 'Main' ? 'Overview' : file
  writeFileSync(join(root, 'client/src/pages', `${name}.css`), out)
  console.log(name, kept.length, 'rules')
}
