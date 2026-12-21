import { describe, it, expect } from 'vitest'
import { onlineConfig, CONNECTIONS } from '../src/online/config.js'

const ok = { VITE_AUTH0_DOMAIN: 'https://t.eu.auth0.com/', VITE_AUTH0_CLIENT_ID: 'abc', VITE_AUTH0_AUDIENCE: 'https://api.ridebase.be', VITE_RIDEBASE_API: 'https://api.ridebase.be/' }

describe('online-config', () => {
  it('weigert ontbrekende instellingen, zonder standaardwaarden', () => {
    expect(() => onlineConfig({})).toThrow(/VITE_AUTH0_DOMAIN/)
    expect(() => onlineConfig({ ...ok, VITE_AUTH0_CLIENT_ID: '' })).toThrow(/CLIENT_ID/)
  })
  it('normaliseert domein en API-adres', () => {
    const c = onlineConfig(ok)
    expect(c.domain).toBe('t.eu.auth0.com')
    expect(c.api).toBe('https://api.ridebase.be')
  })
  it('staat http alleen toe voor localhost', () => {
    expect(onlineConfig({ ...ok, VITE_RIDEBASE_API: 'http://localhost:8800' }).api).toBe('http://localhost:8800')
    expect(() => onlineConfig({ ...ok, VITE_RIDEBASE_API: 'http://api.ridebase.be' })).toThrow(/https/)
    expect(() => onlineConfig({ ...ok, VITE_RIDEBASE_API: 'http://localhost.evil.be' })).toThrow(/https/)
  })
  it('biedt Google, Apple en e-mail aan', () => {
    expect(CONNECTIONS.map(c => c.id)).toEqual(['google-oauth2', 'apple', 'email'])
  })
})
