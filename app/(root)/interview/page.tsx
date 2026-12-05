import InterviewForm from "@/components/InterviewForm";

const Page = () => {
  return (
    <>
      <div className="flex items-center gap-3 mb-6">
        <div className="section-icon">✨</div>
        <h3 className="gradient-text">Create Your Interview</h3>
      </div>

      <InterviewForm />
    </>
  );
};

export default Page;
