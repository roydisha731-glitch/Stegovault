## Summary
Describe the changes introduced in this pull request and the problem they solve.

## Related Issues
Closes #(issue number, if applicable)

## Type of Change
- [ ] Bug fix (non-breaking)
- [ ] New feature (non-breaking)
- [ ] Security hardening / dependency update
- [ ] Documentation or CI update
- [ ] Breaking change (explain migration / backward-compatibility plan below)

## Security & Compatibility Checklist
- [ ] No secrets, `.env` files, private keys, tokens, or local `*.db` files are included
- [ ] Existing StegoVault v1 (`N=2^14`) and v2 (`N=2^17`) encrypted payload decoding remains backward compatible
- [ ] Input validation, upload limits, and sanitized error handling are preserved
- [ ] No sensitive data (passphrases, plaintext messages, password hashes) is logged or written to disk

## Verification
List the exact commands run and their results:
- [ ] `cd backend && python -m pytest -v`
- [ ] `cd frontend && npm run lint`
- [ ] `cd frontend && npm run build`
- [ ] `cd frontend && npm audit`
