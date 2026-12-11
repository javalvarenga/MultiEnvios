// @ts-nocheck
describe('01 - List Shipments', () => {
  beforeEach(() => {
    cy.visit('/');
    // Asumiendo que hay un login previo o sesión activa manejada por el app
    cy.contains('Envíos').click();
  });

  it('should display the shipments table', () => {
    cy.get('table').should('be.visible');
    cy.contains('Nombre del Cliente').should('be.visible');
  });

  it('should show a message when no shipments are present', () => {
    // Este test depende del estado de la DB, pero valida la UI de vacío
    cy.get('body').then(($body) => {
      if ($body.find('tr').length <= 1) {
        cy.contains('No hay envíos disponibles').should('be.visible');
      }
    });
  });
});
