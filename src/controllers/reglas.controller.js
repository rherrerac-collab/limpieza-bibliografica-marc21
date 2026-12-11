const service = require('../services/reglas.service');
exports.list = async (req,res) => res.status(200).json(await service.list());
exports.find = async (req,res) => res.status(200).json(await service.find(req.params.id));
exports.create = async (req,res) => {
  const rule = await service.create(req.body);
  res.location(`/api/reglas/${rule.id}`).status(201).json(rule);
};
exports.update = async (req,res) => res.status(200).json(await service.update(req.params.id,req.body));
exports.remove = async (req,res) => { await service.remove(req.params.id); res.status(204).end(); };
