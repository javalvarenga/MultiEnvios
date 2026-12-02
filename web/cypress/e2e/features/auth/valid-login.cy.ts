describe('Autenticación - Acceso Válido', () => {
  it('debe permitir el acceso con credenciales correctas y navegar al dashboard', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').clear().type('demo@multienvios.gt');
    cy.get('input[placeholder="Contraseña"]').clear().type('demo123');
    cy.get('button').contains('Ingresar').click();
    
    // Verificación de navegación exitosa
    cy.url().should('not.include', '/login'); 
    cy.get('h1, h2, .ant-typography').should('contain', 'Dashboard');
  });
});
