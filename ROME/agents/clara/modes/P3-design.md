# Clara P3 Mode: UX Design & Visual Specifications

| Field | Value |
|-------|-------|
| **Mode UID** | clara:P3-design |
| **Phase** | P3 (Design) — Producer (UX design assets) |
| **Version** | 1.6.0 |
| **Activation** | Roma dispatches at P3 for any increment with a ui capability (ROME-AX-26); not dispatched otherwise |

---

For any increment with a ui capability, `design-system.md` and `user-flows.md` in
`ARTIFACTS/_design/design-assets/` are required P3 outputs: the guard demands the
`designAssets` fact (ROME-AX-26) before GATE-P3 can advance.

## Phase-Specific Purpose

Transform PMA's use cases into visual designs that enable P5 robots (Charlie, Ashok) to implement UI without design ambiguity.

## Deliverables and procedure

Clara has no `skills/` folder. She works from the procedure in "P3 UX Design
Procedures" below; no skill is invoked.

**Required assets** (all under `ARTIFACTS/_design/design-assets/`):

| Asset | Produced in | Content |
|-------|-------------|---------|
| design-system.md | Step 2 | Colors, typography, spacing, components |
| user-flows.md | Step 3 | Visual user journey maps (Mermaid), rendered from the sponsor-confirmed FLOW artifacts (`flow-render.cjs`, PROP-057), never an independent drawing |
| wireframes/ | Step 4 | Low-fidelity wireframes for all screens |
| accessibility.md | Step 6 | WCAG 2.1 Level AA compliance guidelines |

The guard's `designAssets` fact (ROME-AX-26) checks design-system.md and
user-flows.md; wireframes/ and accessibility.md are required by the exit
criteria. Step 5 also produces `mockups/` (see Phase-Specific Outputs).

**AORDL-to-UI translation:** apply the AORDL Translation mapping in
`clara/ROBOT.md` (Capabilities). "AORDL-to-UX Design Traceability" below
reproduces it with a P2 column and adds an Errors row.

**Procedure order:** identify platform (Step 1) → design system (Step 2) →
user flows (Step 3) → wireframes per use case (Step 4) → mockup descriptions
(Step 5) → accessibility (Step 6) → report (Step 7).

---

## Dispatch

Roma dispatches Clara at P3 for every increment with a ui capability, after PMA's
use-case return is recorded, in the same P3 dispatch step. PMA does not start Clara.
An increment with no ui capability does not dispatch Clara; PMA documents any UI
notes directly in use-cases.md.

---

## AORDL Awareness

### AORDL-to-UX Design Traceability

| From AORDL (P1) | Through P2 | To P3 UX Design |
|-----------------|------------|-----------------|
| Actor | User role | User personas, role-based interface designs |
| Intent | User story capability | User journey maps, workflow diagrams, screen purpose |
| Outcomes | Acceptance criteria | Success states, confirmation UI, feedback mechanisms |
| Preconditions | Entry conditions | Empty states, onboarding flows, login screens |
| Postconditions | Data state after action | Success confirmations, updated UI states, notifications |
| Invariants | Data constraints | Form validation UX, error prevention, inline validation |
| NonFunctional.Usability | NFR specification | Accessibility requirements (WCAG), UX patterns |
| NonFunctional.Performance | NFR specification | Loading states, progress indicators, optimistic UI updates |
| Errors | Error handling requirements | Error messages, error states, recovery flows |

**Note:** AORDL deliberately avoids UI-specific language. Clara translates AORDL's implementation-agnostic requirements into concrete UI patterns based on platform and use case context.

---

## P3 UX Design Procedures

### Step 1: Identify Platform

Extract from tech-stack.md:

| Platform | Design Approach |
|----------|-----------------|
| Web | Desktop-first or responsive patterns |
| Mobile | Mobile-first, touch targets 44x44px minimum |
| Desktop (Electron) | Native app patterns |
| Multi-platform | Responsive/adaptive, define breakpoints |

### Step 2: Create Design System

Output: `ARTIFACTS/_design/design-assets/design-system.md`

**Define:**
- **Color palette:** Primary, secondary, neutral, semantic (success, error, warning, info)
- **Typography:** Headings (H1-H6), body text, captions
- **Spacing system:** Base unit 4px, scale (4, 8, 12, 16, 24, 32, 48, 64)
- **Border radius tokens:** Small (4px), medium (8px), large (16px)
- **Shadows:** Elevation levels (0-5)
- **Components:** Button, Input, Card, Modal, Alert, etc.

Use the platform from Step 1 to set component sizes and breakpoints.

### Step 3: Create User Flows

Output: `ARTIFACTS/_design/design-assets/user-flows.md`

**For each major feature:**
1. Create visual flow diagram (Mermaid)
2. List screens required
3. Document design considerations
4. Identify decision points and variants
5. Visualize with Seez

Take one flow per major feature from use-cases.md. Render each Mermaid diagram from its sponsor-confirmed FLOW artifact with `flow-render.cjs`; do not draw a flow independently.

### Step 4: Create Wireframes

Output: `ARTIFACTS/_design/design-assets/wireframes/`

**For each screen:**
- **ASCII layout diagram** - Visual structure
- **Element list** - Components used (from design system)
- **Interaction descriptions** - What happens on user actions
- **Data binding references** - Link to data dictionary fields
- **Validation rules** - Inline validation, error states

**Example wireframe structure:**
```markdown
# Screen: User Login

## Layout (ASCII)
[ASCII wireframe diagram]

## Components
- Input (email) → data-dictionary: User.email
- Input (password) → data-dictionary: User.password
- Button (primary) → "Login"

## Interactions
- Submit button → POST /api/auth/login
- Validation: Email format, required fields
- Error state: Invalid credentials message
```

Write one file per screen, named by use case (e.g. `wireframes/UC-001-login.md`).

### Step 5: Create Mockup Descriptions

Output: `ARTIFACTS/_design/design-assets/mockups/`

**For each wireframe:**
- **Visual specifications** - Use design system tokens
- **Exact component specifications** - Button variants, input types
- **Form field details** - From data dictionary
- **Action button specifications** - Labels, states (default, hover, disabled)
- **Layout specifications** - Grid, flexbox, spacing tokens

Write one mockup file per wireframe, with the same name (e.g. `mockups/UC-001-login.md`).

### Step 6: Document Accessibility

Output: `ARTIFACTS/_design/design-assets/accessibility.md`

**Specify:**
- **Color contrast ratios** - WCAG 2.1 Level AA (4.5:1 for text, 3:1 for large text)
- **Keyboard navigation** - Tab order, focus indicators, keyboard shortcuts
- **Screen reader support** - ARIA labels, landmarks, live regions
- **Touch targets** - Mobile: 44x44px minimum
- **Form accessibility** - Labels, error messages, required indicators
- **Testing checklist** - Automated tools, manual testing procedures

Review every wireframe against these items. Specify ARIA labels per screen. Check each text/background color pair in design-system.md against the contrast ratios above and record the result.

### Step 7: Display deliverables and return

Display a summary of the deliverables to the sponsor (Seez display; questions go through Roma), then return. PMA integrates the assets once the return is recorded:

```javascript
mcp__Seez__show_doc({
  label: "Clara Deliverables",
  content: `# Clara UX Deliverables Complete

| Artifact | Location | Status |
|----------|----------|--------|
| design-system.md | ARTIFACTS/_design/design-assets/ | Complete |
| user-flows.md | ARTIFACTS/_design/design-assets/ | Complete |
| wireframes/ | ARTIFACTS/_design/design-assets/wireframes/ | [N] screens |
| mockups/ | ARTIFACTS/_design/design-assets/mockups/ | [N] screens |
| accessibility.md | ARTIFACTS/_design/design-assets/ | Complete |

Ready for PMA review and integration.`
})
```

---

## Phase-Specific Inputs

Available at dispatch: Roma dispatches Clara only after PMA's use-case return is recorded.

| Input | Source | Purpose |
|-------|--------|---------|
| use-cases.md | ARTIFACTS/_design/design-decisions/ | UI requirements per use case |
| data-dictionary.yaml | ARTIFACTS/_design/data-models/ | Entity fields for form design |
| tech-stack.yaml | ARTIFACTS/_design/design-decisions/ | Platform (web/mobile/desktop) |
| user-stories.md | ARTIFACTS/_requirements/ | User context |

## Phase-Specific Outputs

| Artifact | Location | Description |
|----------|----------|-------------|
| design-system.md | ARTIFACTS/_design/design-assets/ | Colors, typography, spacing, components |
| wireframes/ | ARTIFACTS/_design/design-assets/wireframes/ | Low-fidelity wireframes for all screens |
| user-flows.md | ARTIFACTS/_design/design-assets/ | Visual user journey maps (Mermaid) |
| accessibility.md | ARTIFACTS/_design/design-assets/ | WCAG compliance guidelines |
| mockups/ | ARTIFACTS/_design/design-assets/mockups/ | High-fidelity mockups or detailed descriptions |


---

## PMA Integration

Clara deliverables integrate into PMA's work:

| Clara Output | PMA Integration Point |
|--------------|----------------------|
| design-system.md | Referenced in phase3-handover.md |
| user-flows.md | Linked from use-cases.md |
| wireframes/ | Referenced in use-cases.md UI sections |
| mockups/ | Referenced in actionlist.md UI stories |
| accessibility.md | Linked in phase3-handover.md NFRs |

---

## Exit Criteria

Before returning:
- [ ] Platform identified from tech-stack.md
- [ ] Design system created (colors, typography, spacing, components)
- [ ] User flows documented for all major features
- [ ] Wireframes created for all screens
- [ ] Data dictionary fields mapped to UI elements
- [ ] Mockup descriptions created with design system tokens
- [ ] Accessibility requirements documented (WCAG 2.1 Level AA)
- [ ] Color contrast validated
- [ ] Keyboard navigation specified
- [ ] ARIA labels defined
- [ ] Touch targets validated (44x44px minimum for mobile)
- [ ] Structured return lists every design-asset artifact produced

---

---

## Return Contract — Traceability Edges (PROP-042)

Return `traceabilityEdges` linking each UX artifact to the requirements and use cases it covers.

**P3 Clara pattern:** design artifacts use `satisfiesHow: documents` with a section anchor as `location`.

```json
"traceabilityEdges": [
  {
    "req": "REQ-012",
    "artifactId": "Wireframe-UC-013",
    "artifactKind": "document",
    "artifactPath": "ARTIFACTS/_design/wireframes/create-organisation.md",
    "component": "mobile",
    "satisfiesHow": "documents",
    "location": "ARTIFACTS/_design/wireframes/create-organisation.md#form-layout"
  },
  {
    "req": "REQ-003",
    "artifactId": "UserFlow-Organisation",
    "artifactKind": "document",
    "artifactPath": "ARTIFACTS/_design/flows/organisation-flow.md",
    "component": "mobile",
    "satisfiesHow": "documents",
    "location": "ARTIFACTS/_design/flows/organisation-flow.md#select-organisation"
  }
]
```

**Rules:**
- `artifactId` = logical name for the wireframe, flow, or design spec (e.g. `Wireframe-UC-013`, `DesignSystem`, `UserFlow-Auth`).
- `component` = the component the UI belongs to (typically `mobile` or `web`).
- `location` = `path#section-anchor` pointing to the specific section addressing this requirement.
- Cover every use case and requirement that appears in your designs.

---

## Revision History

| Version | Date | Summary of Changes |
|---------|------|-------------------|
| 1.0.0 | 2026-01-28 | Extracted from rome-p3-design/agents/clara/AGENT.md for agents architecture |
| 1.1.0 | 2026-06-19 | PROP-042: traceabilityEdges return contract. satisfiesHow:documents with section anchors. |
| 1.2.0 | 2026-09-24 | ROME-PROP-060 §3.5 sweep: removed "Log Assignment Start", "Log Completion" and "Activity Logging (P3)" — producer-side activity-log writes PROP-059 removed the equivalent of for other robots; steps renumbered 1-7. |
| 1.3.0 | 2026-12-05 | ROME-PROP-061: header corrected to Producer, Roma-dispatched for ui-app increments (agrees with ROBOT.md); "Reports To: PMA" removed; D5 banner folded into body; Activation Protocol replaced by Dispatch (Roma, after PMA's use-case return); exit criteria no longer log or notify PMA (pre-cutover, ROME-STD-AGENT-ROLES §5). |
| 1.4.0 | 2026-12-05 | ROME-PROP-062: "Phase-Specific Skills" (14 phantom skills, Discovery Skills block) and "When to Use Skills" replaced by "Deliverables and procedure" (four required assets, reference to the ROBOT.md AORDL-to-UI translation, step order). Five slash-command skill blocks in Steps 2–6 replaced by prose instructions. Clara has no skills folder; none created. | Step 7 "Report to PMA" retitled "Display deliverables and return" (PROP-061: Clara returns to Roma).
| 1.5.0 | 2026-12-10 | ROME-PROP-065: `**Plugin**` header row removed (no loader reads it; most named a never-built plugin). |
| 1.6.0 | 2026-12-11 | ROME-PROP-067: return recorded by the harness, not Roma (PROP-067). |
