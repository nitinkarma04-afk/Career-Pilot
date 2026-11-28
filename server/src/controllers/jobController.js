const JobDescription = require('../models/JobDescription');

const getJobDescription = async (req, res, next) => {
  try {
    let job = await JobDescription.findOne({ userId: req.user.userId }).sort({ createdAt: -1 });
    if (!job) {
      job = {
        company: 'Target Tech Corp',
        jobTitle: 'Software Development Engineer',
        description: 'Seeking a motivated SDE-1 candidate with solid React, Node, SQL and DSA capabilities.',
        requiredSkills: ['React', 'JavaScript', 'SQL', 'DSA'],
        preferredSkills: ['Docker', 'TypeScript', 'System Design']
      };
    }
    res.json({ success: true, job });
  } catch (error) {
    next(error);
  }
};

const saveJobDescription = async (req, res, next) => {
  try {
    const { company, jobTitle, description, requiredSkills, preferredSkills } = req.body;

    const job = await JobDescription.findOneAndUpdate(
      { userId: req.user.userId },
      {
        $set: {
          company: company || 'Target Tech Corp',
          jobTitle: jobTitle || 'Software Development Engineer',
          description,
          requiredSkills: requiredSkills || [],
          preferredSkills: preferredSkills || []
        }
      },
      { new: true, upsert: true }
    );

    res.json({ success: true, message: 'Job description saved', job });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getJobDescription,
  saveJobDescription
};
