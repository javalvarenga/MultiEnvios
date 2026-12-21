// @ts-nocheck
describe('Login - Valid Access', () => {
  it('should allow login with valid credentials', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').type('demo@multienvios.gt');
    cy.get('input[type="password"]').type('demo123');
    cy.get('button').contains('Ingresar').click();
    cy.url().should('not.include', '/login');
    cy.contains('Dashboard').should('be.visible');
  });
});
