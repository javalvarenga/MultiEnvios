describe('Regresión - Flujo Completo', () => {
  it('debe realizar login válido y navegar al listado de envíos', () => {
    cy.visit('/');
    cy.get('input[placeholder="Correo electrónico"]').clear().type('demo@multienvios.gt');
    cy.get('input[placeholder="Contraseña"]').clear().type('demo123');
    cy.get('button').contains('Ingresar').click();
    
    // Navegación al listado de envíos (asumiendo Sidebar con enlace a Envíos/Shipments)
    cy.get('nav, .ant-menu').contains('Envíos').click();
    cy.get('h1, h2, .ant-typography').should('contain', 'Envíos');
  });
});
