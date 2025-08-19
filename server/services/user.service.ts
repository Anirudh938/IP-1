import UserModel from '../models/users.model';
import { SafeUser, User, UserCredentials, UserResponse } from '../types/user';

/**
 * Helper function to create a SafeUser object
 */
const createSafeUser = (user: any): SafeUser => {
  const { password, ...safeUser } = user.toObject ? user.toObject() : user;
  return safeUser as SafeUser;
};

/**
 * Saves a new user to the database.
 *
 * @param {User} user - The user object to be saved, containing user details like username, password, etc.
 * @returns {Promise<UserResponse>} - Resolves with the saved user object (without the password) or an error message.
 */
export const saveUser = async (user: User): Promise<UserResponse> => {
  try {
    const result = await UserModel.create({
      username: user.username.trim(),
      password: user.password,
      dateJoined: user.dateJoined || new Date(),
    });
    return createSafeUser(result);
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
      return { error: 'Username already exists' };
    }
    return { error: 'Error when saving a user' };
  }
};

/**
 * Retrieves a user from the database by their username.
 *
 * @param {string} username - The username of the user to find.
 * @returns {Promise<UserResponse>} - Resolves with the found user object (without the password) or an error message.
 */
export const getUserByUsername = async (username: string): Promise<UserResponse> => {
  try {
    const user = await UserModel.findOne({ username: username.trim() });

    if (!user) {
      return { error: 'User not found' };
    }

    return createSafeUser(user);
  } catch (error) {
    return { error: 'Unable to fetch the User' };
  }
};

/**
 * Authenticates a user by verifying their username and password.
 *
 * @param {UserCredentials} loginCredentials - An object containing the username and password.
 * @returns {Promise<UserResponse>} - Resolves with the authenticated user object (without the password) or an error message.
 */
export const loginUser = async (loginCredentials: UserCredentials): Promise<UserResponse> => {
  try {
    const user = await UserModel.findOne({
      username: loginCredentials.username.trim(),
      password: loginCredentials.password,
    });

    if (!user) {
      return { error: 'Invalid username or password' };
    }

    return createSafeUser(user);
  } catch (error) {
    return { error: 'Error when authenticating user' };
  }
};

/**
 * Deletes a user from the database by their username.
 *
 * @param {string} username - The username of the user to delete.
 * @returns {Promise<UserResponse>} - Resolves with the deleted user object (without the password) or an error message.
 */
export const deleteUserByUsername = async (username: string): Promise<UserResponse> => {
  try {
    const deletedUser = await UserModel.findOneAndDelete({ username: username.trim() });

    if (!deletedUser) {
      return { error: 'User not found' };
    }

    return createSafeUser(deletedUser);
  } catch (error) {
    return { error: 'Unable to delete the user' };
  }
};

/**
 * Updates user information in the database.
 *
 * @param {string} username - The username of the user to update.
 * @param {Partial<User>} updates - An object containing the fields to update and their new values.
 * @returns {Promise<UserResponse>} - Resolves with the updated user object (without the password) or an error message.
 */
export const updateUser = async (
  username: string,
  updates: Partial<User>,
): Promise<UserResponse> => {
  try {
    const validUpdates = { ...updates };
    delete validUpdates._id;
    if (validUpdates.username) {
      validUpdates.username = validUpdates.username.trim();
    }
    const updatedUser = await UserModel.findOneAndUpdate(
      { username: username.trim() },
      validUpdates,
      { new: true, runValidators: true },
    );
    if (!updatedUser) {
      return { error: 'User not found' };
    }

    return createSafeUser(updatedUser);
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
      return { error: 'Username already exists' };
    }
    return { error: 'Unable to update the user' };
  }
};
