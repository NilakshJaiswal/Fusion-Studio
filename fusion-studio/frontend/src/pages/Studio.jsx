import GenerationWorkspace from '@/components/studio/GenerationWorkspace';

const Studio = () => (
  <GenerationWorkspace
    generationType="motion_control"
    title="Motion Control"
    subtitle="Drive a still image with a reference video to generate motion."
    showResolution={false}
  />
);

export default Studio;
