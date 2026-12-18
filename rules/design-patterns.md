# Software Design Patterns (reference)

Use these as a vocabulary of reusable solutions, not a mandate. Apply only when a real recurring design problem exists and the surrounding codebase has no established pattern already (per `rules/ui-components.md` "Match the repo's existing patterns first").

- **Creational**: Singleton (one instance), Factory Method (create without exposing class), Abstract Factory (families of related objects), Builder (step-by-step construction), Prototype (clone existing).
- **Structural**: Adapter (bridge incompatible interfaces), Bridge (separate abstraction from implementation), Composite (uniform treatment of parts and wholes), Decorator (add behavior dynamically), Facade (simplified front to a subsystem), Flyweight (share state across many small objects), Proxy (controlled/lazy substitute).
- **Behavioral**: Chain of Responsibility (request through handlers), Command (action as object), Iterator (sequential access), Mediator (centralize interaction), Memento (capture/restore state), Observer (notify subscribers), State (behavior changes with state), Strategy (swappable algorithms), Template Method (skeleton with customizable steps), Visitor (algorithms separate from objects).
- **Architectural**: MVC (data/presentation/interaction split), MVVM (reactive UI-view-model binding), Repository (collection-like data access), Layered (UI/business/persistence layers), Microservices (independently deployable services), Event-driven (communicate via events).

Notes:
- Prefer existing house patterns and installed dependencies over introducing a new pattern.
- Never add a pattern for its own sake; the shortest working diff wins (`ponytail`).
- Design-direction choices (modal vs page, layout, interaction) still go through Laya/Jev per `rules/laya-first.md`.