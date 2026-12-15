import { ErrorMatcher } from "#assertions/matcher-types/index";
import { doesErrorMatch } from "#assertions/predicates/index";

export let rejects = ErrorMatcher.async('rejects', {
  match: doesErrorMatch,
});
