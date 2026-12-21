describe('Login Flow - Success', () => {
  it('should log in successfully with valid credentials', () => {
    cy.visit('/');
    
    // Using Ant Design input selectors (usually based on placeholder or type)
    cy.get('input[placeholder="Correo electrónico"]').clear().type('demo@multienvios.gt');
    cy.get('input[placeholder="Contraseña"]').clear().type('demo123');
    
    cy.get('button').contains('Ingresar').click();
    
    // Assuming successful login redirects or changes the UI to Dashboard
    cy.url().should('not.contain', '/login');
    cy.contains('MULTIENVÍOS GT').should('be.visible');
  });
});
