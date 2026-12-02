// @ts-nocheck
describe('Login Error Messages', () => {
  it('should show validation error when email is empty', () => {
    cy.visit('/');
    cy.get('input[type="password"]').type('anypass');
    cy.get('button').contains('Ingresar').click();
    cy.contains('El correo electrónico es requerido').should('be.visible');
  });

  it('should show validation error when password is empty', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').type('demo@multienvios.gt');
    cy.get('button').contains('Ingresar').click();
    cy.contains('La contraseña es requerida').should('be.visible');
  });
});
