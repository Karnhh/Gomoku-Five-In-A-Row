// For the tests of the rules of a room: what a rule answers.
import type { Failure, RoomResult } from './roomResult.ts';

/** The room after an act that has to be allowed. */
export function ok<Room>(answer: RoomResult<Room>): Room {
  if (!answer.ok) throw new Error(answer.error);
  return answer.room;
}

/** Why an act that has to be refused was refused. */
export function refused(answer: RoomResult<unknown>): Failure {
  if (answer.ok) throw new Error('This should have been refused');
  return answer;
}
