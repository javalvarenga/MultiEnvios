// Importamos el soporte para que los comandos personalizados estén disponibles
import '../../support/commands';

describe('Acceso y Navegación Principal', () => {
  beforeEach(() => {
    // Usamos el comando personalizado definido en support/commands.ts
    cy.login('admin@example.com', 'password123');
  });

  it('debe cargar el Dashboard y mostrar elementos clave', () => {
    cy.visit('/dashboard');
    cy.url().should('include', '/dashboard');
    cy.contains('Dashboard').should('be.visible');
    cy.get('aside').should('be.visible'); // Sidebar
  });

  it('debe cargar la vista de Envíos (Historial)', () => {
    cy.visit('/shipments');
    cy.url().should('include', '/shipments');
    cy.contains('Historial').should('be.visible');
  });

  it('debe navegar entre Dashboard y Envíos mediante el Sidebar', () => {
    cy.visit('/dashboard');
    
    // Navegar a Historial
    cy.contains('Historial').click();
    cy.url().should('include', '/shipments');
    
    // Navegar de vuelta al Dashboard
    cy.contains('Dashboard').click();
    cy.url().should('include', '/dashboard');
  });
});
