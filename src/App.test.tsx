import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import App from './App'

describe('App', () => {
  it('renders the private The English Family sign-in surface', () => {
    const html = renderToStaticMarkup(<App />)

    expect(html).toContain('The English Family')
    expect(html).toContain('Quên mật khẩu?')
    expect(html).toContain('name="username"')
    expect(html).not.toContain('Sign Up')
  })
})
