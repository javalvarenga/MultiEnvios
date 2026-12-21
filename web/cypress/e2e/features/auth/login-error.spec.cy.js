describe('Login Flow - Error Messages', () => {
  it('should show a validation error when fields are empty', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').clear();
    cy.get('input[type="password"]').clear();
    cy.get('button').contains('Ingresar').click();
    
    cy.contains('Ingrese email y contraseña').should('be.visible');
  });
});
