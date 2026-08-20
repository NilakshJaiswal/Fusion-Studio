import GenerationWorkspace from '@/components/studio/GenerationWorkspace';

const AnimateReplace = () => (
  <GenerationWorkspace
    generationType="animate_replace"
    title="Animate Replace"
    subtitle="Replace the subject in a video using a reference image."
    showResolution={true}
  />
);

export default AnimateReplace;
