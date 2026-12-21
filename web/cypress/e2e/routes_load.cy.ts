// @ts-nocheck
describe('Routes Load', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').type('demo@multienvios.gt');
    cy.get('input[type="password"]').type('demo123');
    cy.get('button').contains('Ingresar').click();
  });

  it('should load the root route after login', () => {
    cy.url().should('not.include', '/login');
    cy.get('h1').should('be.visible');
  });

  it('should respond and show content for /dashboard', () => {
    cy.visit('/dashboard');
    cy.get('h1').contains('Dashboard').should('be.visible');
  });

  it('should respond and show content for /shipments', () => {
    cy.visit('/shipments');
    cy.get('h1').contains('Envíos').should('be.visible');
  });
});
