pm.test('HTTPS y disponibilidad', () => {
  pm.expect(pm.request.url.toString()).to.match(/^https:\/\//);
  pm.response.to.have.status(200);
  pm.expect(pm.response.json()).to.deep.equal({ status: 'ready' });
});
pm.test('Readiness no se almacena en caché', () => {
  pm.expect(pm.response.headers.get('Cache-Control')).to.include('no-store');
});
pm.test('Cabeceras de seguridad', () => {
  pm.expect(pm.response.headers.get('X-Content-Type-Options')).to.equal('nosniff');
  pm.expect(pm.response.headers.get('Strict-Transport-Security')).to.be.a('string').and.not.empty;
});
