import { NetflixMockup, GreenbiteMockup, RagMockup, FraudMockup, AiApplyMockup, ResearchMockup } from './visuals/ProjectVisuals';

const visuals = {
  netflix: NetflixMockup,
  greenbite: GreenbiteMockup,
  rag: RagMockup,
  fraud: FraudMockup,
  aiapply: AiApplyMockup,
  research: ResearchMockup,
};

export default function ProjectVisual({ type }) {
  const Visual = visuals[type] || FraudMockup;
  return <Visual />;
}
