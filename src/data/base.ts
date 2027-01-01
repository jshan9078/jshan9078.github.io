const firstName = 'Jonathan';
const lastName = 'Shanmuganantham';

const BaseData = {
  firstName,
  lastName,
  interests: 'evals, cloud coding agents, and post-training',
  get fullName() {
    return `${firstName} ${lastName}`;
  },
};

export default BaseData;
