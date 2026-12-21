// @ts-nocheck
describe('Login - Field Validation', () => {
  it('should show error when fields are empty', () => {
    cy.visit('/');
    cy.get('button').contains('Ingresar').click();
    // Assuming the app has basic validation or shows an error for empty fields
    cy.contains('Credenciales inválidas').should('be.visible');
  });
});
