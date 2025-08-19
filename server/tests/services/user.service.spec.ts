import { ObjectId } from 'mongodb';
import UserModel from '../../models/users.model';
import {
  deleteUserByUsername,
  getUserByUsername,
  loginUser,
  saveUser,
  updateUser,
} from '../../services/user.service';
import { SafeUser, User, UserCredentials } from '../../types/user';
import { user, safeUser } from '../mockData.models';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const mockingoose = require('mockingoose');

describe('User model', () => {
  beforeEach(() => {
    mockingoose.resetAll();
  });

  describe('saveUser', () => {
    beforeEach(() => {
      mockingoose.resetAll();
    });

    it('should return the saved user', async () => {
      mockingoose(UserModel).toReturn(user, 'create');

      const savedUser = (await saveUser(user)) as SafeUser;

      expect(savedUser._id).toBeDefined();
      expect(savedUser.username).toEqual(user.username);
      expect(savedUser.dateJoined).toEqual(user.dateJoined);
    });

    it('should return error when username already exists', async () => {
      const duplicateError = new Error('Duplicate key error') as Error & { code: number };
      duplicateError.code = 11000;
      const mockCreate = jest.spyOn(UserModel, 'create').mockRejectedValue(duplicateError);
      const result = await saveUser(user);
      expect(result).toHaveProperty('error', 'Username already exists');
      mockCreate.mockRestore();
    });

    it('should set dateJoined to current date if not provided', async () => {
      const userWithoutDate: User = {
        username: user.username,
        password: user.password,
        dateJoined: undefined as never,
      };
      mockingoose(UserModel).toReturn(user, 'create');
      const savedUser = (await saveUser(userWithoutDate)) as SafeUser;
      expect(savedUser._id).toBeDefined();
      expect(savedUser.username).toEqual(user.username);
    });

    it('should return error when save operation fails', async () => {
      const mockCreate = jest
        .spyOn(UserModel, 'create')
        .mockRejectedValue(new Error('Database error'));
      const result = await saveUser(user);
      expect(result).toHaveProperty('error', 'Error when saving a user');
      mockCreate.mockRestore();
    });
  });
});

describe('getUserByUsername', () => {
  beforeEach(() => {
    mockingoose.resetAll();
  });

  it('should return the matching user', async () => {
    mockingoose(UserModel).toReturn(safeUser, 'findOne');
    const retrievedUser = (await getUserByUsername(user.username)) as SafeUser;
    expect(retrievedUser.username).toEqual(user.username);
    expect(retrievedUser.dateJoined).toEqual(user.dateJoined);
  });

  it('should return error when user not found', async () => {
    mockingoose(UserModel).toReturn(null, 'findOne');
    const result = await getUserByUsername('nonexistent');
    expect(result).toHaveProperty('error', 'User not found');
  });

  it('should return error when database operation fails', async () => {
    mockingoose(UserModel).toReturn(new Error('Database error'), 'findOne');
    const result = await getUserByUsername(user.username);
    expect(result).toHaveProperty('error', 'Unable to fetch the User');
  });

  it('should trim username before searching', async () => {
    mockingoose(UserModel).toReturn(safeUser, 'findOne');
    const retrievedUser = (await getUserByUsername('  testuser  ')) as SafeUser;
    expect(retrievedUser.username).toEqual(user.username);
  });

  it('should not return password field', async () => {
    const userWithPassword = { ...user, password: 'secret123' };
    mockingoose(UserModel).toReturn(userWithPassword, 'findOne');
    const retrievedUser = (await getUserByUsername(user.username)) as SafeUser;
    expect(retrievedUser).not.toHaveProperty('password');
    expect(retrievedUser.username).toEqual(user.username);
  });
});

describe('loginUser', () => {
  beforeEach(() => {
    mockingoose.resetAll();
  });

  it('should return the user if authentication succeeds', async () => {
    mockingoose(UserModel).toReturn(safeUser, 'findOne');

    const credentials: UserCredentials = {
      username: user.username,
      password: user.password,
    };

    const loggedInUser = (await loginUser(credentials)) as SafeUser;

    expect(loggedInUser.username).toEqual(user.username);
    expect(loggedInUser.dateJoined).toEqual(user.dateJoined);
  });

  it('should return error when user not found', async () => {
    mockingoose(UserModel).toReturn(null, 'findOne');
    const credentials: UserCredentials = {
      username: 'nonexistent',
      password: 'password123',
    };
    const result = await loginUser(credentials);
    expect(result).toHaveProperty('error', 'Invalid username or password');
  });

  it('should return error when password is incorrect', async () => {
    mockingoose(UserModel).toReturn(null, 'findOne');
    const credentials: UserCredentials = {
      username: user.username,
      password: 'wrongpassword',
    };
    const result = await loginUser(credentials);
    expect(result).toHaveProperty('error', 'Invalid username or password');
  });

  it('should return error when database operation fails', async () => {
    mockingoose(UserModel).toReturn(new Error('Database error'), 'findOne');
    const credentials: UserCredentials = {
      username: user.username,
      password: user.password,
    };
    const result = await loginUser(credentials);
    expect(result).toHaveProperty('error', 'Error when authenticating user');
  });

  it('should trim username before authentication', async () => {
    mockingoose(UserModel).toReturn(safeUser, 'findOne');
    const credentials: UserCredentials = {
      username: '  testuser  ',
      password: user.password,
    };
    const loggedInUser = (await loginUser(credentials)) as SafeUser;
    expect(loggedInUser.username).toEqual(user.username);
  });

  it('should not return password field', async () => {
    const userWithPassword = { ...user, password: 'secret123' };
    mockingoose(UserModel).toReturn(userWithPassword, 'findOne');
    const credentials: UserCredentials = {
      username: user.username,
      password: user.password,
    };
    const loggedInUser = (await loginUser(credentials)) as SafeUser;
    expect(loggedInUser).not.toHaveProperty('password');
    expect(loggedInUser.username).toEqual(user.username);
  });
});

describe('deleteUserByUsername', () => {
  beforeEach(() => {
    mockingoose.resetAll();
  });

  it('should return the deleted user when deleted succesfully', async () => {
    mockingoose(UserModel).toReturn(safeUser, 'findOneAndDelete');

    const deletedUser = (await deleteUserByUsername(user.username)) as SafeUser;

    expect(deletedUser.username).toEqual(user.username);
    expect(deletedUser.dateJoined).toEqual(user.dateJoined);
  });
  it('should return error when user not found', async () => {
    mockingoose(UserModel).toReturn(null, 'findOneAndDelete');
    const result = await deleteUserByUsername('nonexistent');
    expect(result).toHaveProperty('error', 'User not found');
  });

  it('should return error when database operation fails', async () => {
    mockingoose(UserModel).toReturn(new Error('Database error'), 'findOneAndDelete');
    const result = await deleteUserByUsername(user.username);
    expect(result).toHaveProperty('error', 'Unable to delete the user');
  });

  it('should trim username before deletion', async () => {
    mockingoose(UserModel).toReturn(safeUser, 'findOneAndDelete');
    const deletedUser = (await deleteUserByUsername('  testuser  ')) as SafeUser;
    expect(deletedUser.username).toEqual(user.username);
  });

  it('should not return password field', async () => {
    const userWithPassword = { ...user, password: 'secret123' };
    mockingoose(UserModel).toReturn(userWithPassword, 'findOneAndDelete');
    const deletedUser = (await deleteUserByUsername(user.username)) as SafeUser;
    expect(deletedUser).not.toHaveProperty('password');
    expect(deletedUser.username).toEqual(user.username);
  });
});

describe('updateUser', () => {
  const updatedUser: User = {
    ...user,
    password: 'newPassword',
  };

  const safeUpdatedUser: SafeUser = {
    username: user.username,
    dateJoined: user.dateJoined,
  };

  const updates: Partial<User> = {
    password: 'newPassword',
  };

  beforeEach(() => {
    mockingoose.resetAll();
  });

  it('should return the updated user when updated succesfully', async () => {
    mockingoose(UserModel).toReturn(safeUpdatedUser, 'findOneAndUpdate');

    const result = (await updateUser(user.username, updates)) as SafeUser;

    expect(result.username).toEqual(user.username);
    expect(result.username).toEqual(updatedUser.username);
    expect(result.dateJoined).toEqual(user.dateJoined);
    expect(result.dateJoined).toEqual(updatedUser.dateJoined);
  });

  it('should return error when user not found', async () => {
    mockingoose(UserModel).toReturn(null, 'findOneAndUpdate');
    const result = await updateUser('nonexistent', updates);
    expect(result).toHaveProperty('error', 'User not found');
  });

  it('should return error when username already exists', async () => {
    const duplicateError = new Error('Duplicate key error') as Error & { code: number };
    duplicateError.code = 11000;
    mockingoose(UserModel).toReturn(duplicateError, 'findOneAndUpdate');
    const usernameUpdates = { username: 'existinguser' };
    const result = await updateUser(user.username, usernameUpdates);
    expect(result).toHaveProperty('error', 'Username already exists');
  });

  it('should return error when database operation fails', async () => {
    mockingoose(UserModel).toReturn(new Error('Database error'), 'findOneAndUpdate');
    const result = await updateUser(user.username, updates);
    expect(result).toHaveProperty('error', 'Unable to update the user');
  });

  it('should trim username before updating', async () => {
    mockingoose(UserModel).toReturn(safeUpdatedUser, 'findOneAndUpdate');
    const result = (await updateUser('  testuser  ', updates)) as SafeUser;
    expect(result.username).toEqual(user.username);
  });

  it('should not include _id in updates', async () => {
    const updatesWithId = {
      _id: new ObjectId('507f1f77bcf86cd799439011'),
      password: 'newpassword',
    };
    mockingoose(UserModel).toReturn(safeUpdatedUser, 'findOneAndUpdate');
    const result = (await updateUser(user.username, updatesWithId)) as SafeUser;
    expect(result.username).toEqual(user.username);
  });

  it('should not return password field', async () => {
    const userWithPassword = { ...updatedUser, password: 'newsecret123' };
    mockingoose(UserModel).toReturn(userWithPassword, 'findOneAndUpdate');
    const result = (await updateUser(user.username, updates)) as SafeUser;
    expect(result).not.toHaveProperty('password');
    expect(result.username).toEqual(user.username);
  });
});
